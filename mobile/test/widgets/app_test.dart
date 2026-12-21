import 'dart:io';

import 'package:ctracer_mobile/app.dart';
import 'package:ctracer_mobile/data/exam_repository.dart';
import 'package:ctracer_mobile/screens/practice_screen.dart';
import 'package:ctracer_mobile/services/local_store.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../fakes.dart';

/// Reads assets straight from disk, without the isolate rootBundle uses for big files.
class DiskBundle extends CachingAssetBundle {
  @override
  Future<ByteData> load(String key) async => ByteData.sublistView(File(key).readAsBytesSync());

  @override
  Future<String> loadString(String key, {bool cache = true}) async => File(key).readAsStringSync();
}

Future<void> scrollPracticeTo(WidgetTester tester, Finder target) async {
  await tester.scrollUntilVisible(
    target,
    300,
    scrollable: find.descendant(of: find.byType(PracticeScreen), matching: find.byType(Scrollable)).first,
  );
  await tester.ensureVisible(target.first);
  await tester.pumpAndSettle();
}

Future<void> tapOption(WidgetTester tester, String letter) async {
  await tester.ensureVisible(find.text(letter));
  await tester.pumpAndSettle();
  await tester.tap(find.text(letter));
  await tester.pump();
}

Future<FakePurchases> pumpApp(WidgetTester tester, {bool owned = false}) async {
  tester.view.physicalSize = const Size(1170, 2532);
  tester.view.devicePixelRatio = 3;
  addTearDown(tester.view.reset);
  SharedPreferences.setMockInitialValues({});
  final store = await LocalStore.open();
  final purchases = FakePurchases()..owned = owned;
  await tester.pumpWidget(
    CtracerApp(
      store: store,
      repository: ExamRepository(bundle: DiskBundle()),
      auth: FakeAuth(),
      sync: FakeSync(),
      purchases: purchases,
    ),
  );
  for (var i = 0; i < 50 && find.byType(NavigationBar).evaluate().isEmpty; i++) {
    await tester.pump(const Duration(milliseconds: 20));
  }
  await tester.pumpAndSettle();
  return purchases;
}

void main() {
  testWidgets('home shows the first certification and its study actions', (tester) async {
    await pumpApp(tester);
    expect(find.text('CCAR-F'), findsOneWidget);
    expect(find.text('Quick drill'), findsOneWidget);
    expect(find.text('Unlock every mock and flash card'), findsOneWidget);
  });

  testWidgets('the study material opens down to a task statement', (tester) async {
    await pumpApp(tester);
    await tester.tap(find.text('Learn'));
    await tester.pumpAndSettle();
    await tester.tap(find.byType(ListTile).first);
    await tester.pumpAndSettle();
    expect(find.text('Task statements'.toUpperCase()), findsOneWidget);
    await tester.tap(find.text('1.1'));
    await tester.pumpAndSettle();
    expect(find.text('Key rules'), findsOneWidget);
  });

  testWidgets('a drill question gives feedback after Check', (tester) async {
    await pumpApp(tester);
    await tester.tap(find.text('Quick drill'));
    await tester.pumpAndSettle();
    expect(find.text('1 of 10'), findsOneWidget);
    final check = find.widgetWithText(FilledButton, 'Check');
    expect(tester.widget<FilledButton>(check).onPressed, isNull, reason: 'nothing chosen yet');
    // Choose as many options as the question asks for.
    final need = find.textContaining('Choose ').evaluate().isEmpty
        ? 1
        : int.parse((tester.widget<Text>(find.textContaining('Choose ')).data!).replaceAll(RegExp(r'[^0-9]'), ''));
    for (final letter in ['A', 'B', 'C'].take(need)) {
      await tapOption(tester, letter);
    }
    await tester.tap(check);
    await tester.pumpAndSettle();
    expect(find.text('Explanation'), findsOneWidget);
    expect(find.widgetWithText(FilledButton, 'Next'), findsOneWidget);
  });

  testWidgets('locked mock papers lead to the unlock, and buying opens them', (tester) async {
    await pumpApp(tester);
    await tester.tap(find.text('Practice'));
    await tester.pumpAndSettle();
    await scrollPracticeTo(tester, find.widgetWithText(OutlinedButton, 'Unlock'));
    await tester.tap(find.widgetWithText(OutlinedButton, 'Unlock').first);
    await tester.pumpAndSettle();
    expect(find.text(r'Unlock for $4.99'), findsOneWidget);
    await tester.tap(find.text(r'Unlock for $4.99'));
    await tester.pumpAndSettle();
    expect(find.widgetWithText(OutlinedButton, 'Unlock'), findsNothing);
  });

  testWidgets('a timed mock can be started, answered and submitted', (tester) async {
    await pumpApp(tester, owned: true);
    await tester.tap(find.text('Practice'));
    await tester.pumpAndSettle();
    await scrollPracticeTo(tester, find.widgetWithText(FilledButton, 'Timed'));
    await tester.tap(find.widgetWithText(FilledButton, 'Timed').first);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.text('1 of 60'), findsOneWidget);
    await tapOption(tester, 'A');
    await tester.tap(find.widgetWithText(TextButton, 'Submit'));
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.text('Submit the mock?'), findsOneWidget);
    await tester.tap(find.widgetWithText(FilledButton, 'Submit').last);
    await tester.pump();
    await tester.pump(const Duration(seconds: 1));
    await tester.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 50)));
    await tester.pump(const Duration(seconds: 1));
    expect(find.text('By domain'.toUpperCase()), findsOneWidget);
  });
}
