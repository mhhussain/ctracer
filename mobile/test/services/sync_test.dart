import 'dart:convert';

import 'package:ctracer_mobile/engine/scoring.dart';
import 'package:ctracer_mobile/models/attempt.dart';
import 'package:ctracer_mobile/models/learn.dart';
import 'package:ctracer_mobile/services/sync_service.dart';
import 'package:flutter_test/flutter_test.dart';

import '../helpers.dart';

void main() {
  final b = loadBundle('ccar-f');
  final paper = b.papers.first;

  Attempt finished() {
    final answers = {
      0: paper.questions[0].correctIndexes,
      3: [1],
    };
    return Attempt(
      id: 'm1',
      examId: 'ccar-f',
      kind: AttemptKind.mock,
      timed: true,
      paperId: paper.id,
      paperTitle: paper.title,
      qids: paper.questions.map((q) => q.qid).toList(),
      createdAt: 1000,
      durationMs: 120 * 60000,
      submittedAt: 2000,
      answers: answers,
      flags: {3},
      score: scoreQuestions(b.blueprint, paper.questions, answers),
    );
  }

  test('a phone mock is stored for the web as a practice attempt, never a timed one', () {
    final r = webAttemptRecord(finished(), b);
    expect(r['mode'], 'practice', reason: 'only server-scored timed sittings may reach the leaderboard');
    expect(r['timed'], isTrue);
    expect(r['source'], 'mobile');
    expect(r['bankVersion'], 2);
    expect((r['instances'] as List).length, paper.questions.length);
    expect((r['scenarios'] as List).length, paper.scenarios.length);
    expect(r['answers'], {
      '0': paper.questions[0].correctIndexes,
      '3': [1],
    });
    expect(r['flags'], {'3': true});
    // Firestore takes only JSON-like values.
    expect(() => jsonEncode(r), returnsNormally);
  });

  test('attempts read back from the account keep their answers and score', () {
    final record = {...webAttemptRecord(finished(), b), 'id': 'm1'};
    final a = attemptFromWeb(jsonDecode(jsonEncode(record)) as Map<String, dynamic>, {'ccar-f'})!;
    expect(a.source, 'mobile');
    expect(a.answers[3], [1]);
    expect(a.flags, {3});
    expect(a.score!.scaled, finished().score!.scaled);
  });

  test('server-scored timed attempts from the web use their review picks', () {
    final instances = paper.questions
        .take(2)
        .map((q) => q.toInstanceJson()..['opts'] = q.options.map((o) => {'text': o.text}).toList())
        .toList();
    final a = attemptFromWeb(
      {
        'id': 'session1',
        'mode': 'timed',
        'examId': 'ccar-f',
        'paperId': paper.id,
        'bankVersion': 2,
        'submittedAt': 5000,
        'instances': instances,
        'answers': {},
        'review': [
          {
            'selected': [2],
            'correct': [1],
          },
          {
            'selected': [],
            'correct': [0],
          },
        ],
        'score': {'scaled': 400, 'pct': 50, 'correct': 1, 'total': 2, 'pass': false, 'perDomain': {}},
      },
      {'ccar-f'},
    )!;
    expect(a.source, 'web');
    expect(a.timed, isTrue);
    expect(a.answers, {
      0: [2],
    });
    expect(a.score!.scaled, 400);
  });

  test('old-bank and unknown-exam attempts are skipped', () {
    expect(
      attemptFromWeb(
        {
          'id': 'x',
          'score': {'pct': 80},
          'instances': [
            {'qid': 'q1'},
          ],
        },
        {'ccar-f'},
      ),
      isNull,
    );
    expect(
      attemptFromWeb(
        {
          'id': 'y',
          'examId': 'zzz',
          'bankVersion': 2,
          'score': {},
          'instances': [
            {'qid': 'q'},
          ],
        },
        {'ccar-f'},
      ),
      isNull,
    );
  });

  test('the older CCAR-F quick reference becomes sections', () {
    final sections = parseReference({
      'models': [
        {'name': 'Haiku', 'cost': r'$', 'use': 'Routing'},
      ],
      'claudeCode': {
        'claudeMd': [
          {'level': 'User', 'path': '~/.claude/CLAUDE.md'},
        ],
      },
    });
    expect(sections.map((s) => s.title), ['Models', 'CLAUDE.md levels']);
    expect(sections.first.rows.single.k, 'Haiku');
    expect(sections.first.rows.single.v, r'$ · Routing');
    expect(b.content.reference, isNotEmpty);
  });
}
