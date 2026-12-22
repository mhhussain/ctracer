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

/// Taps option [index] (0 = A) of the question on screen.
Future<void> tapOption(WidgetTester tester, int index) async {
  final option = find.byKey(ValueKey('option-$index'));
  await tester.ensureVisible(option);
  await tester.pumpAndSettle();
  await tester.tap(option);
  await tester.pump();
}

Future<void> pumpApp(WidgetTester tester) async {
  tester.view.physicalSize = const Size(1170, 2532);
  tester.view.devicePixelRatio = 3;
  addTearDown(tester.view.reset);
  SharedPreferences.setMockInitialValues({});
  final store = await LocalStore.open();
  await tester.pumpWidget(
    CtracerApp(
      store: store,
      repository: ExamRepository(bundle: DiskBundle()),
      auth: FakeAuth(),
      sync: FakeSync(),
    ),
  );
  for (var i = 0; i < 50 && find.byType(NavigationBar).evaluate().isEmpty; i++) {
    await tester.pump(const Duration(milliseconds: 20));
  }
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('home shows the first certification and its study actions', (tester) async {
    await pumpApp(tester);
    expect(find.text('CCAR-F'), findsOneWidget);
    expect(find.text('Quick drill'), findsOneWidget);
    expect(find.text('Unlock every mock and flash card'), findsNothing, reason: 'a paid download has no unlock');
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
    final hint = find.byKey(const ValueKey('choose-hint'));
    final need = hint.evaluate().isEmpty
        ? 1
        : int.parse(tester.widget<Text>(hint).data!.replaceAll(RegExp(r'[^0-9]'), ''));
    for (var i = 0; i < need; i++) {
      await tapOption(tester, i);
    }
    await tester.tap(check);
    await tester.pumpAndSettle();
    expect(find.text('Explanation'), findsOneWidget);
    expect(find.widgetWithText(FilledButton, 'Next'), findsOneWidget);
  });

  testWidgets('every mock paper can be started, with nothing locked', (tester) async {
    await pumpApp(tester);
    await tester.tap(find.text('Practice'));
    await tester.pumpAndSettle();
    await scrollPracticeTo(tester, find.text('Mock exam 5'));
    expect(find.byIcon(Icons.lock_outline), findsNothing);
    expect(find.widgetWithText(OutlinedButton, 'Unlock'), findsNothing);
  });

  testWidgets('a timed mock can be started, answered and submitted', (tester) async {
    await pumpApp(tester);
    await tester.tap(find.text('Practice'));
    await tester.pumpAndSettle();
    await scrollPracticeTo(tester, find.widgetWithText(FilledButton, 'Timed'));
    await tester.tap(find.widgetWithText(FilledButton, 'Timed').first);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.text('1 of 60'), findsOneWidget);
    await tapOption(tester, 0);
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
