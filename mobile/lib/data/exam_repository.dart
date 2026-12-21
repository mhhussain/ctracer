import 'dart:convert';

import 'package:flutter/services.dart';

import '../models/exam.dart';
import '../models/learn.dart';

/// Everything the app knows about one exam, loaded from assets/exams/{examId}.json.
class ExamBundle {
  ExamBundle({required this.blueprint, required this.content, required this.papers});
  final Blueprint blueprint;
  final LearnContent content;
  final List<Paper> papers;

  String get examId => blueprint.examId;

  Paper? paper(String id) {
    for (final p in papers) {
      if (p.id == id) return p;
    }
    return null;
  }

  Scenario? scenarioFor(Question q) {
    if (q.scenarioId == null) return null;
    for (final p in papers) {
      final s = p.scenario(q.scenarioId);
      if (s != null) return s;
    }
    return null;
  }

  late final Map<String, Question> _byId = {for (final e in allQuestions) e.question.qid: e.question};
  Question? question(String qid) => _byId[qid];

  int paperIndex(String paperId) => papers.indexWhere((p) => p.id == paperId);

  /// Every question of the exam with the paper it came from.
  Iterable<({Paper paper, Question question})> get allQuestions sync* {
    for (final p in papers) {
      for (final q in p.questions) {
        yield (paper: p, question: q);
      }
    }
  }

  factory ExamBundle.fromJson(Map<String, dynamic> j) => ExamBundle(
    blueprint: Blueprint.fromJson(j['blueprint']),
    content: LearnContent.fromJson(j['content']),
    papers: (j['papers'] as List).cast<Map<String, dynamic>>().map(Paper.fromJson).toList(),
  );
}

/// Reads the bundled exam files. Content ships with the app, so it works offline.
class ExamRepository {
  ExamRepository({AssetBundle? bundle}) : _bundle = bundle ?? rootBundle;
  final AssetBundle _bundle;
  final _cache = <String, Future<ExamBundle>>{};

  Future<List<ExamSummary>> manifest() async {
    final raw = jsonDecode(await _bundle.loadString('assets/exams/manifest.json')) as Map<String, dynamic>;
    return (raw['exams'] as List).cast<Map<String, dynamic>>().map(ExamSummary.fromJson).toList();
  }

  Future<ExamBundle> load(String examId) => _cache.putIfAbsent(examId, () async {
    final text = await _bundle.loadString('assets/exams/$examId.json');
    return ExamBundle.fromJson(jsonDecode(text) as Map<String, dynamic>);
  });
}
