// Flash cards are built from the Learn module, so they always match the study material:
// glossary terms, decision rules ("when ... then ...") and exam traps ("trap ... instead ...").
import '../config/access.dart';
import '../models/learn.dart';

enum DeckKind { glossary, rules, traps }

extension DeckKindLabel on DeckKind {
  String get label => switch (this) {
    DeckKind.glossary => 'Glossary',
    DeckKind.rules => 'Decision rules',
    DeckKind.traps => 'Exam traps',
  };
  String get frontHint => switch (this) {
    DeckKind.glossary => 'Define the term',
    DeckKind.rules => 'What should you do?',
    DeckKind.traps => 'What is the better answer?',
  };
}

class Flashcard {
  const Flashcard({
    required this.id,
    required this.kind,
    required this.domain,
    required this.front,
    required this.back,
  });
  final String id;
  final DeckKind kind;
  final String domain;
  final String front;
  final String back;
}

List<Flashcard> buildCards(String examId, LearnContent c) {
  final cards = <Flashcard>[];
  for (final g in c.glossary) {
    cards.add(
      Flashcard(
        id: '$examId:g:${_slug(g.term)}',
        kind: DeckKind.glossary,
        domain: g.domain,
        front: g.term,
        back: g.def,
      ),
    );
  }
  c.rules.forEach((domain, rules) {
    for (var i = 0; i < rules.length; i++) {
      cards.add(
        Flashcard(
          id: '$examId:r:$domain:${_slug(rules[i].when)}',
          kind: DeckKind.rules,
          domain: domain,
          front: rules[i].when,
          back: rules[i].then,
        ),
      );
    }
  });
  c.traps.forEach((domain, traps) {
    for (var i = 0; i < traps.length; i++) {
      cards.add(
        Flashcard(
          id: '$examId:t:$domain:${_slug(traps[i].trap)}',
          kind: DeckKind.traps,
          domain: domain,
          front: traps[i].trap,
          back: traps[i].instead,
        ),
      );
    }
  });
  return cards;
}

/// The cards the user can study: all of them with the unlock, otherwise the first few of each deck.
List<Flashcard> allowedCards(List<Flashcard> all, {required bool unlocked}) {
  if (unlocked) return all;
  final seen = <DeckKind, int>{};
  return all.where((c) => (seen[c.kind] = (seen[c.kind] ?? 0) + 1) <= Access.freeCardsPerDeck).toList();
}

// Ids come from the card text, so they stay stable when cards are added or reordered.
String _slug(String s) {
  final base = s.toLowerCase().replaceAll(RegExp(r'[^a-z0-9]+'), '-');
  final trimmed = base.length > 48 ? base.substring(0, 48) : base;
  return '$trimmed-${_hash(s)}';
}

int _hash(String s) {
  var h = 0x811c9dc5;
  for (final c in s.codeUnits) {
    h ^= c;
    h = (h * 0x01000193) & 0xffffffff;
  }
  return h;
}

/// Leitner scheduling: a card moves up a box when you know it and back to box 1 when you don't.
class CardState {
  CardState({this.box = 0, this.due = 0});

  /// 0 = never studied, 1..5 = Leitner box.
  int box;

  /// Epoch millis when the card is next due.
  int due;

  bool get isNew => box == 0;

  static const intervalsDays = [0, 1, 3, 7, 16, 35];
  static const maxBox = 5;

  void review({required bool knewIt, required DateTime now}) {
    box = knewIt ? (box + 1).clamp(1, maxBox) : 1;
    final days = knewIt ? intervalsDays[box] : 0;
    // A missed card comes back in ten minutes; known cards on their box interval.
    due = now.add(knewIt ? Duration(days: days) : const Duration(minutes: 10)).millisecondsSinceEpoch;
  }

  Map<String, int> toJson() => {'box': box, 'due': due};
  factory CardState.fromJson(Map<String, dynamic> j) => CardState(box: j['box'] ?? 0, due: j['due'] ?? 0);
}

/// Due cards first (oldest due first), then new cards, up to [limit].
List<Flashcard> studyQueue(
  List<Flashcard> cards,
  Map<String, CardState> states,
  DateTime now, {
  int limit = 20,
  int newLimit = 10,
}) {
  final nowMs = now.millisecondsSinceEpoch;
  final due = cards.where((c) {
    final s = states[c.id];
    return s != null && !s.isNew && s.due <= nowMs;
  }).toList()..sort((a, b) => states[a.id]!.due.compareTo(states[b.id]!.due));
  final fresh = cards.where((c) => states[c.id]?.isNew ?? true).take(newLimit);
  return [...due, ...fresh].take(limit).toList();
}

int dueCount(List<Flashcard> cards, Map<String, CardState> states, DateTime now) {
  final nowMs = now.millisecondsSinceEpoch;
  return cards.where((c) {
    final s = states[c.id];
    return s != null && !s.isNew && s.due <= nowMs;
  }).length;
}
