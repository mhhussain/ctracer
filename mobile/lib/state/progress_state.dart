import 'dart:async';

import 'package:flutter/foundation.dart';

import '../data/exam_repository.dart';
import '../engine/flashcards.dart';
import '../engine/scoring.dart';
import '../models/attempt.dart';
import '../models/exam.dart';
import '../services/local_store.dart';
import '../services/sync_service.dart';

/// Per-exam progress that only this app keeps: drill history, flash cards, checklist.
class ExamProgress {
  ExamProgress();
  final Map<String, QuestionStat> questions = {};
  final Map<String, CardState> cards = {};
  final Map<String, bool> checklist = {};

  Map<String, dynamic> toJson() => {
    'questions': questions.map((k, v) => MapEntry(k, v.toJson())),
    'cards': cards.map((k, v) => MapEntry(k, v.toJson())),
    'checklist': checklist,
  };

  factory ExamProgress.fromJson(Map<String, dynamic>? j) {
    final p = ExamProgress();
    if (j == null) return p;
    (j['questions'] as Map? ?? const {}).forEach(
      (k, v) => p.questions['$k'] = QuestionStat.fromJson((v as Map).cast()),
    );
    (j['cards'] as Map? ?? const {}).forEach((k, v) => p.cards['$k'] = CardState.fromJson((v as Map).cast()));
    (j['checklist'] as Map? ?? const {}).forEach((k, v) => p.checklist['$k'] = v == true);
    return p;
  }

  /// Combines the phone's copy with the account's copy: the most recent review of each item wins.
  void mergeFrom(ExamProgress other) {
    other.questions.forEach((k, v) {
      final mine = questions[k];
      if (mine == null || v.lastSeen > mine.lastSeen) questions[k] = v;
    });
    other.cards.forEach((k, v) {
      final mine = cards[k];
      if (mine == null || v.due > mine.due) cards[k] = v;
    });
    other.checklist.forEach((k, v) => checklist[k] = (checklist[k] ?? false) || v);
  }
}

class ProgressState extends ChangeNotifier {
  ProgressState(this._store, this._sync);
  final LocalStore _store;
  final SyncService _sync;

  static const _attemptsKey = 'attempts';
  static const _activeKey = 'active_mock';
  static const maxAttempts = 150;

  final List<Attempt> attempts = [];
  Attempt? activeMock;
  final Map<String, ExamProgress> _exams = {};
  String? _uid;
  final _pushTimers = <String, Timer>{};
  bool syncing = false;
  String? syncError;

  void init() {
    final raw = _store.readJson(_attemptsKey);
    if (raw is List) {
      for (final a in raw) {
        try {
          attempts.add(Attempt.fromJson((a as Map).cast()));
        } catch (_) {}
      }
    }
    final active = _store.readJson(_activeKey);
    if (active is Map) {
      try {
        activeMock = Attempt.fromJson(active.cast());
      } catch (_) {}
    }
  }

  ExamProgress exam(String examId) => _exams.putIfAbsent(examId, () {
    final raw = _store.readJson('progress:$examId');
    return ExamProgress.fromJson(raw is Map ? raw.cast() : null);
  });

  List<Attempt> mocksFor(String examId) =>
      attempts.where((a) => a.examId == examId && a.kind == AttemptKind.mock && a.submitted).toList()
        ..sort((a, b) => (b.submittedAt ?? 0).compareTo(a.submittedAt ?? 0));

  /// Best scaled score per paper of one exam.
  Map<String, int> bestByPaper(String examId) {
    final out = <String, int>{};
    for (final a in mocksFor(examId)) {
      final s = a.score?.scaled;
      if (a.paperId == null || s == null) continue;
      if (s > (out[a.paperId!] ?? -1)) out[a.paperId!] = s;
    }
    return out;
  }

  // ---- mock exams ----

  Attempt startMock(ExamBundle bundle, Paper paper, {required bool timed}) {
    final a = Attempt(
      id: Attempt.newId(),
      examId: bundle.examId,
      kind: AttemptKind.mock,
      timed: timed,
      paperId: paper.id,
      paperTitle: paper.title,
      qids: paper.questions.map((q) => q.qid).toList(),
      createdAt: DateTime.now().millisecondsSinceEpoch,
      durationMs: timed ? bundle.blueprint.minutes * 60 * 1000 : null,
    );
    activeMock = a;
    _saveActive();
    notifyListeners();
    return a;
  }

  void answerMock(int index, List<int> selection) {
    final a = activeMock;
    if (a == null) return;
    final sel = normalizeSelection(selection);
    if (sel.isEmpty) {
      a.answers.remove(index);
    } else {
      a.answers[index] = sel;
    }
    _saveActive();
    notifyListeners();
  }

  void toggleFlag(int index) {
    final a = activeMock;
    if (a == null) return;
    if (!a.flags.remove(index)) a.flags.add(index);
    _saveActive();
    notifyListeners();
  }

  void abandonMock() {
    activeMock = null;
    _store.writeJson(_activeKey, null);
    notifyListeners();
  }

  /// Scores the active mock, saves it and, when signed in, copies it to the web history.
  Attempt? submitMock(ExamBundle bundle) {
    final a = activeMock;
    if (a == null) return null;
    final paper = bundle.paper(a.paperId!)!;
    a.submittedAt = DateTime.now().millisecondsSinceEpoch;
    a.score = scoreQuestions(bundle.blueprint, paper.questions, a.answers);
    _recordQuestions(bundle.examId, paper.questions, a.answers, a.submittedAt!);
    activeMock = null;
    _store.writeJson(_activeKey, null);
    _addAttempt(a);
    final uid = _uid;
    if (uid != null) {
      _sync.pushMock(uid, a, bundle).catchError((Object e) => debugPrint('mock sync failed: $e'));
    }
    return a;
  }

  // ---- drills ----

  /// Records one answered drill question (drills give feedback question by question).
  void recordDrillAnswer(String examId, Question q, List<int> selection) {
    _recordQuestions(examId, [q], {0: selection}, DateTime.now().millisecondsSinceEpoch);
  }

  Attempt saveDrill(ExamBundle bundle, List<Question> questions, Map<int, List<int>> answers) {
    final now = DateTime.now().millisecondsSinceEpoch;
    final a = Attempt(
      id: Attempt.newId(),
      examId: bundle.examId,
      kind: AttemptKind.drill,
      timed: false,
      paperTitle: 'Practice drill',
      qids: questions.map((q) => q.qid).toList(),
      createdAt: now,
      submittedAt: now,
      answers: answers,
      score: scoreQuestions(bundle.blueprint, questions, answers),
    );
    _addAttempt(a);
    return a;
  }

  void _recordQuestions(String examId, List<Question> qs, Map<int, List<int>> answers, int at) {
    final p = exam(examId);
    for (var i = 0; i < qs.length; i++) {
      final ok = isAnswerCorrect(answers[i], qs[i].correctIndexes);
      final s = p.questions.putIfAbsent(qs[i].qid, QuestionStat.new);
      s
        ..seen += 1
        ..correct += ok ? 1 : 0
        ..lastCorrect = ok
        ..lastSeen = at;
    }
    _saveExam(examId);
  }

  int missedCount(String examId) => exam(examId).questions.values.where((s) => s.seen > 0 && !s.lastCorrect).length;

  // ---- flash cards and checklist ----

  void reviewCard(String examId, Flashcard card, {required bool knewIt}) {
    exam(examId).cards.putIfAbsent(card.id, CardState.new).review(knewIt: knewIt, now: DateTime.now());
    _saveExam(examId);
  }

  void setChecklist(String examId, String itemId, bool done) {
    exam(examId).checklist[itemId] = done;
    _saveExam(examId);
  }

  // ---- persistence and sync ----

  void _addAttempt(Attempt a) {
    attempts.removeWhere((x) => x.id == a.id);
    attempts.insert(0, a);
    attempts.sort((x, y) => (y.submittedAt ?? 0).compareTo(x.submittedAt ?? 0));
    if (attempts.length > maxAttempts) attempts.removeRange(maxAttempts, attempts.length);
    _store.writeJson(_attemptsKey, attempts.where((x) => x.source == 'mobile').map((x) => x.toJson()).toList());
    notifyListeners();
  }

  void _saveActive() => _store.writeJson(_activeKey, activeMock?.toJson());

  void _saveExam(String examId) {
    _store.writeJson('progress:$examId', exam(examId).toJson());
    notifyListeners();
    final uid = _uid;
    if (uid == null) return;
    _pushTimers[examId]?.cancel();
    _pushTimers[examId] = Timer(const Duration(seconds: 3), () {
      _sync.pushState(uid, examId, exam(examId).toJson()).catchError((Object e) => debugPrint('state sync failed: $e'));
    });
  }

  /// Called when the user signs in or out. On sign-in, pulls the account's history
  /// (including mocks sat on the web) and merges it with what is on the phone.
  Future<void> setUser(String? uid, Map<String, ExamBundle> Function() bundles) async {
    if (uid == _uid) return;
    _uid = uid;
    attempts.removeWhere((a) => a.source == 'web');
    if (uid == null || !_sync.available) {
      notifyListeners();
      return;
    }
    syncing = true;
    syncError = null;
    notifyListeners();
    try {
      final all = bundles();
      final remote = await _sync.fetchAttempts(uid);
      final known = attempts.map((a) => a.id).toSet();
      for (final r in remote) {
        final a = attemptFromWeb(r, all.keys.toSet());
        if (a == null || known.contains(a.id)) continue;
        attempts.add(a);
      }
      attempts.sort((x, y) => (y.submittedAt ?? 0).compareTo(x.submittedAt ?? 0));
      for (final examId in all.keys) {
        final remoteState = await _sync.fetchState(uid, examId);
        final p = exam(examId);
        if (remoteState != null) p.mergeFrom(ExamProgress.fromJson(remoteState));
        _store.writeJson('progress:$examId', p.toJson());
        await _sync.pushState(uid, examId, p.toJson());
      }
      // Mocks finished on this phone before signing in go up to the account too.
      for (final a in attempts.where((a) => a.source == 'mobile' && a.kind == AttemptKind.mock && a.submitted)) {
        if (remote.any((r) => r['id'] == a.id)) continue;
        final b = all[a.examId];
        if (b != null) await _sync.pushMock(uid, a, b);
      }
    } catch (e) {
      syncError = 'Could not sync with your account. Your progress is still saved on this phone.';
      debugPrint('sync failed: $e');
    } finally {
      syncing = false;
      notifyListeners();
    }
  }

  /// Clears this phone's progress for [examIds] (the account copy is left alone).
  Future<void> resetLocal(Iterable<String> examIds) async {
    attempts.clear();
    activeMock = null;
    _exams.clear();
    for (final id in examIds) {
      await _store.writeJson('progress:$id', null);
    }
    await _store.writeJson(_attemptsKey, null);
    await _store.writeJson(_activeKey, null);
    notifyListeners();
  }

  @override
  void dispose() {
    for (final t in _pushTimers.values) {
      t.cancel();
    }
    super.dispose();
  }
}
