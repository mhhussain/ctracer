import 'package:flutter/foundation.dart';

import '../data/exam_repository.dart';
import '../models/exam.dart';
import '../services/local_store.dart';

/// Which certification the user is studying, and its loaded content.
class ExamState extends ChangeNotifier {
  ExamState(this._repo, this._store);
  final ExamRepository _repo;
  final LocalStore _store;

  static const _key = 'selected_exam';

  List<ExamSummary> exams = const [];
  ExamBundle? bundle;
  Object? error;

  String? get examId => bundle?.examId;

  Future<void> init() async {
    try {
      exams = await _repo.manifest();
      final saved = _store.getString(_key);
      final id = exams.any((e) => e.examId == saved) ? saved! : exams.first.examId;
      bundle = await _repo.load(id);
    } catch (e) {
      error = e;
    }
    notifyListeners();
  }

  Future<void> select(String examId) async {
    if (examId == this.examId) return;
    bundle = await _repo.load(examId);
    await _store.setString(_key, examId);
    notifyListeners();
  }

  Future<ExamBundle> bundleFor(String examId) => _repo.load(examId);

  /// Every exam's content, e.g. to read back attempts saved for other exams.
  Future<Map<String, ExamBundle>> loadAll() async => {for (final e in exams) e.examId: await _repo.load(e.examId)};
}
