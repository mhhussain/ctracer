import 'dart:convert';
import 'dart:io';

import 'package:ctracer_mobile/data/exam_repository.dart';

/// Exam ids in the generated manifest.
List<String> examIds() {
  final m = jsonDecode(File('assets/exams/manifest.json').readAsStringSync()) as Map<String, dynamic>;
  return (m['exams'] as List).map((e) => e['examId'] as String).toList();
}

final _cache = <String, ExamBundle>{};

/// Loads an exam straight from assets/exams/ (tests run from the mobile/ folder).
ExamBundle loadBundle(String examId) => _cache.putIfAbsent(
  examId,
  () => ExamBundle.fromJson(jsonDecode(File('assets/exams/$examId.json').readAsStringSync()) as Map<String, dynamic>),
);
