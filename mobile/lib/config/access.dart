/// What the free download includes, and what the one-time unlock adds.
/// Change the product here: every screen asks this class, nothing else decides.
class Access {
  const Access(this.unlocked);

  /// True once the user owns the unlock (or in a debug build with the dev unlock on).
  final bool unlocked;

  /// RevenueCat entitlement that the one-time purchase grants.
  static const entitlementId = 'pro';

  /// Mock papers that are free, counted from the first paper of each exam.
  static const freePapers = 1;

  /// Flash cards that are free in each deck (glossary, decision rules, exam traps) of each exam.
  static const freeCardsPerDeck = 8;

  /// Study material (Learn) is free for every exam, like on the web.
  bool get learn => true;

  bool paper(int paperIndex) => unlocked || paperIndex < freePapers;

  /// Drills draw from every paper when unlocked, otherwise only from the free papers.
  bool drillFromPaper(int paperIndex) => paper(paperIndex);

  /// "Missed questions" review needs the unlock.
  bool get missedDrill => unlocked;

  static const unlockFeatures = [
    'All 5 mock exams for every certification, timed or untimed',
    'Practice drills from the full question bank, by domain',
    'A drill of the questions you missed',
    'Every flash card deck, with spaced repetition',
  ];
}
