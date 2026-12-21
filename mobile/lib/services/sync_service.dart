import 'package:cloud_firestore/cloud_firestore.dart';

import '../data/exam_repository.dart';
import '../engine/scoring.dart';
import '../models/attempt.dart';
import '../models/exam.dart';

/// Copies progress to Firestore for signed-in users, in the shapes the web app reads.
abstract class SyncService {
  bool get available;

  /// Saves a finished mock to users/{uid}/exam_attempts so it shows in the web app's history.
  Future<void> pushMock(String uid, Attempt attempt, ExamBundle bundle);

  /// Mock attempts saved by either app, as raw Firestore data.
  Future<List<Map<String, dynamic>>> fetchAttempts(String uid);

  /// App-only progress (flash cards, drill history, checklist) for one exam.
  Future<void> pushState(String uid, String examId, Map<String, dynamic> state);
  Future<Map<String, dynamic>?> fetchState(String uid, String examId);
}

class NoSyncService implements SyncService {
  @override
  bool get available => false;
  @override
  Future<void> pushMock(String uid, Attempt attempt, ExamBundle bundle) async {}
  @override
  Future<List<Map<String, dynamic>>> fetchAttempts(String uid) async => const [];
  @override
  Future<void> pushState(String uid, String examId, Map<String, dynamic> state) async {}
  @override
  Future<Map<String, dynamic>?> fetchState(String uid, String examId) async => null;
}

class FirestoreSyncService implements SyncService {
  FirestoreSyncService([FirebaseFirestore? db]) : _db = db ?? FirebaseFirestore.instance;
  final FirebaseFirestore _db;

  @override
  bool get available => true;

  CollectionReference<Map<String, dynamic>> _attempts(String uid) =>
      _db.collection('users').doc(uid).collection('exam_attempts');

  @override
  Future<void> pushMock(String uid, Attempt attempt, ExamBundle bundle) =>
      _attempts(uid).doc(attempt.id).set(webAttemptRecord(attempt, bundle));

  @override
  Future<List<Map<String, dynamic>>> fetchAttempts(String uid) async {
    final snap = await _attempts(uid).orderBy('submittedAt', descending: true).limit(100).get();
    return snap.docs.map((d) {
      final data = d.data();
      final at = data['submittedAt'];
      return {
        ...data,
        'id': d.id,
        // The web's server-scored attempts store a Timestamp; everything else uses epoch millis.
        'submittedAt': at is Timestamp ? at.millisecondsSinceEpoch : at,
      };
    }).toList();
  }

  DocumentReference<Map<String, dynamic>> _state(String uid, String examId) =>
      _db.collection('users').doc(uid).collection('mobile').doc(examId);

  @override
  Future<void> pushState(String uid, String examId, Map<String, dynamic> state) =>
      _state(uid, examId).set({...state, 'updatedAt': FieldValue.serverTimestamp()}, SetOptions(merge: true));

  @override
  Future<Map<String, dynamic>?> fetchState(String uid, String examId) async => (await _state(uid, examId).get()).data();
}

/// A mobile mock in the record shape the web app stores for practice attempts
/// (web/src/hooks/useExamAttempts.js), so the web history and review screens show it.
///
/// It is saved with mode 'practice', never 'timed': the web leaderboard only counts
/// server-scored timed sittings (functions/postToLeaderboard.js reads mode == 'timed'),
/// and a score worked out on the phone should not post there.
Map<String, dynamic> webAttemptRecord(Attempt a, ExamBundle bundle) {
  final paper = a.paperId == null ? null : bundle.paper(a.paperId!);
  final byId = {for (final e in bundle.allQuestions) e.question.qid: e.question};
  final questions = a.qids.map((id) => byId[id]).whereType<Question>().toList();
  return {
    'mode': 'practice',
    'timed': a.timed,
    'source': 'mobile',
    'bankVersion': 2,
    'examId': a.examId,
    'paperId': a.paperId,
    'paperTitle': a.paperTitle,
    'createdAt': a.createdAt,
    'submittedAt': a.submittedAt,
    'durationMs': a.durationMs,
    'submitted': true,
    'answers': a.answers.map((k, v) => MapEntry('$k', v)),
    'flags': {for (final f in a.flags) '$f': true},
    'checked': <String, bool>{},
    'scenarios': (paper?.scenarios ?? const <Scenario>[]).map((s) => s.toJson()).toList(),
    'instances': questions.map((q) => q.toInstanceJson()).toList(),
    'score': a.score?.toJson(),
  };
}

/// Reads an attempt saved by the web app (or by this app) back into an [Attempt].
/// Returns null for attempts this app can't show (unknown exam, or the old pre-scenario bank).
Attempt? attemptFromWeb(Map<String, dynamic> j, Set<String> knownExams) {
  final examId = (j['examId'] as String?) ?? 'ccar-f';
  if (!knownExams.contains(examId)) return null;
  final score = j['score'];
  final bankVersion = j['bankVersion'] ?? (score is Map ? score['bankVersion'] : null);
  if (bankVersion != 2 || score is! Map) return null;
  final instances = (j['instances'] as List? ?? const []).cast<Map>();
  final qids = instances.map((i) => '${i['qid']}').toList();
  if (qids.isEmpty) return null;
  final createdAt = (j['createdAt'] as num?)?.toInt() ?? (j['submittedAt'] as num?)?.toInt() ?? 0;
  final source = j['source'] == 'mobile' ? 'mobile' : 'web';
  // Server-scored timed attempts keep the picks in review[], not answers.
  var answers = Attempt.parseAnswers(j['answers']);
  final review = j['review'];
  if (answers.isEmpty && review is List) {
    answers = Attempt.parseAnswers({
      for (var i = 0; i < review.length; i++)
        if (review[i] is Map && review[i]['selected'] != null) '$i': review[i]['selected'],
    });
  }
  return Attempt(
    id: '${j['id']}',
    examId: examId,
    kind: AttemptKind.mock,
    timed: j['mode'] == 'timed' || j['timed'] == true,
    paperId: j['paperId'] as String?,
    paperTitle: (j['paperTitle'] as String?) ?? '',
    qids: qids,
    createdAt: createdAt,
    durationMs: (j['durationMs'] as num?)?.toInt(),
    submittedAt: (j['submittedAt'] as num?)?.toInt() ?? createdAt,
    answers: answers,
    flags: (j['flags'] as Map? ?? const {}).entries
        .where((e) => e.value == true)
        .map((e) => int.tryParse('${e.key}'))
        .whereType<int>()
        .toSet(),
    score: Score.fromJson(score.cast<String, dynamic>()),
    source: source,
  );
}
