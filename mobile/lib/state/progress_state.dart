import 'package:flutter/foundation.dart';

import '../data/exam_repository.dart';
import '../engine/flashcards.dart';
import '../engine/scoring.dart';
import '../models/attempt.dart';
import '../models/exam.dart';
import '../services/local_store.dart';

/// Per-exam progress: how each question went in drills, and each flash card's Leitner box.
class ExamProgress {
  final Map<String, QuestionStat> questions = {};
  final Map<String, CardState> cards = {};

  Map<String, dynamic> toJson() => {
    'questions': questions.map((k, v) => MapEntry(k, v.toJson())),
    'cards': cards.map((k, v) => MapEntry(k, v.toJson())),
  };

  factory ExamProgress.fromJson(Map<String, dynamic>? j) {
    final p = ExamProgress._();
    if (j == null) return p;
    (j['questions'] as Map? ?? const {}).forEach(
      (k, v) => p.questions['$k'] = QuestionStat.fromJson((v as Map).cast()),
    );
    (j['cards'] as Map? ?? const {}).forEach((k, v) => p.cards['$k'] = CardState.fromJson((v as Map).cast()));
    return p;
  }
  ExamProgress._();
}

/// Everything the user has done, saved on the device only.
class ProgressState extends ChangeNotifier {
  ProgressState(this._store);
  final LocalStore _store;

  static const _attemptsKey = 'drills';
  static const maxAttempts = 100;

  final List<Attempt> attempts = [];
  final Map<String, ExamProgress> _exams = {};

  void init() {
    final raw = _store.readJson(_attemptsKey);
    if (raw is List) {
      for (final a in raw) {
        try {
          attempts.add(Attempt.fromJson((a as Map).cast()));
        } catch (_) {}
      }
    }
  }

  ExamProgress exam(String examId) => _exams.putIfAbsent(examId, () {
    final raw = _store.readJson('progress:$examId');
    return ExamProgress.fromJson(raw is Map ? raw.cast() : null);
  });

  List<Attempt> drillsFor(String examId) => attempts.where((a) => a.examId == examId).toList();

  /// Records one checked drill question (drills give feedback question by question).
  void recordAnswer(String examId, Question q, List<int> selection) {
    final s = exam(examId).questions.putIfAbsent(q.qid, QuestionStat.new);
    final ok = isAnswerCorrect(selection, q.correctIndexes);
    s
      ..seen += 1
      ..correct += ok ? 1 : 0
      ..lastCorrect = ok
      ..lastSeen = DateTime.now().millisecondsSinceEpoch;
    _saveExam(examId);
  }

  Attempt saveDrill(ExamBundle bundle, List<Question> questions, Map<int, List<int>> answers) {
    final a = Attempt(
      id: Attempt.newId(),
      examId: bundle.examId,
      qids: questions.map((q) => q.qid).toList(),
      submittedAt: DateTime.now().millisecondsSinceEpoch,
      answers: answers,
      score: scoreQuestions(bundle.blueprint, questions, answers),
    );
    attempts.insert(0, a);
    if (attempts.length > maxAttempts) attempts.removeRange(maxAttempts, attempts.length);
    _store.writeJson(_attemptsKey, attempts.map((x) => x.toJson()).toList());
    notifyListeners();
    return a;
  }

  void reviewCard(String examId, Flashcard card, {required bool knewIt}) {
    exam(examId).cards.putIfAbsent(card.id, CardState.new).review(knewIt: knewIt, now: DateTime.now());
    _saveExam(examId);
  }

  void _saveExam(String examId) {
    _store.writeJson('progress:$examId', exam(examId).toJson());
    notifyListeners();
  }

  /// Clears this phone's progress for [examIds].
  Future<void> resetAll(Iterable<String> examIds) async {
    attempts.clear();
    _exams.clear();
    await _store.writeJson(_attemptsKey, null);
    for (final id in examIds) {
      await _store.writeJson('progress:$id', null);
    }
    notifyListeners();
  }
}
