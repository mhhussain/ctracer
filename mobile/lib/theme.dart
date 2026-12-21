import 'package:material_ui/material_ui.dart';

/// Dark-first theme matching the web app (Linear/Vercel look, domain colour coding).
class AppTheme {
  static const _accent = Color(0xFFD97757); // Claude orange

  static ThemeData dark() => _build(Brightness.dark);
  static ThemeData light() => _build(Brightness.light);

  static ThemeData _build(Brightness b) {
    final scheme = ColorScheme.fromSeed(
      seedColor: _accent,
      brightness: b,
    ).copyWith(surface: b == Brightness.dark ? const Color(0xFF0E0E10) : null);
    return ThemeData(
      colorScheme: scheme,
      useMaterial3: true,
      scaffoldBackgroundColor: scheme.surface,
      cardTheme: CardThemeData(
        elevation: 0,
        color: b == Brightness.dark ? const Color(0xFF17171A) : scheme.surfaceContainerLow,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(14),
          side: BorderSide(color: scheme.outlineVariant.withValues(alpha: 0.4)),
        ),
        margin: EdgeInsets.zero,
      ),
      appBarTheme: AppBarTheme(backgroundColor: scheme.surface, scrolledUnderElevation: 0, centerTitle: false),
      listTileTheme: const ListTileThemeData(contentPadding: EdgeInsets.symmetric(horizontal: 16)),
    );
  }
}

/// Domain colour names used in the exam content (web/src/index.css).
Color domainColor(String name) => switch (name) {
  'amber' => const Color(0xFFF5A524),
  'violet' => const Color(0xFF9D7BFF),
  'emerald' => const Color(0xFF34D399),
  'sky' => const Color(0xFF38BDF8),
  'pink' => const Color(0xFFF472B6),
  'cyan' => const Color(0xFF22D3EE),
  'orange' => const Color(0xFFFB923C),
  'lime' => const Color(0xFFA3E635),
  _ => const Color(0xFF9CA3AF),
};
