import 'dart:io';

import 'package:ctracer_mobile/app.dart';
import 'package:ctracer_mobile/data/exam_repository.dart';
import 'package:ctracer_mobile/screens/profile_screen.dart';
import 'package:ctracer_mobile/services/local_store.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Reads assets straight from disk, without the isolate rootBundle uses for big files.
class DiskBundle extends CachingAssetBundle {
  @override
  Future<ByteData> load(String key) async => ByteData.sublistView(File(key).readAsBytesSync());

  @override
  Future<String> loadString(String key, {bool cache = true}) async => File(key).readAsStringSync();
}

/// Taps option [index] (0 = A) of the question on screen.
Future<void> tapOption(WidgetTester tester, int index) async {
  final option = find.byKey(ValueKey('option-$index'));
  await tester.ensureVisible(option);
  await tester.pumpAndSettle();
  await tester.tap(option);
  await tester.pump();
}

/// Answers the question on screen with as many options as it asks for, then checks it.
Future<void> answerAndCheck(WidgetTester tester) async {
  final hint = find.byKey(const ValueKey('choose-hint'));
  final need = hint.evaluate().isEmpty
      ? 1
      : int.parse(tester.widget<Text>(hint).data!.replaceAll(RegExp(r'[^0-9]'), ''));
  for (var i = 0; i < need; i++) {
    await tapOption(tester, i);
  }
  await tester.tap(find.widgetWithText(FilledButton, 'Check'));
  await tester.pumpAndSettle();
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
    ),
  );
  for (var i = 0; i < 50 && find.byType(NavigationBar).evaluate().isEmpty; i++) {
    await tester.pump(const Duration(milliseconds: 20));
  }
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('the app has exactly Learn, Practice, Cards and Profile', (tester) async {
    await pumpApp(tester);
    final labels = tester.widgetList<NavigationDestination>(find.byType(NavigationDestination)).map((d) => d.label);
    expect(labels, ['Learn', 'Practice', 'Cards', 'Profile']);
  });

  testWidgets('Learn opens a domain down to a task statement', (tester) async {
    await pumpApp(tester);
    await tester.tap(find.byType(ListTile).first);
    await tester.pumpAndSettle();
    expect(find.text('Task statements'.toUpperCase()), findsOneWidget);
    await tester.tap(find.text('1.1'));
    await tester.pumpAndSettle();
    expect(find.text('Key rules'), findsOneWidget);
  });

  testWidgets('a 10-question drill runs to its results', (tester) async {
    await pumpApp(tester);
    await tester.tap(find.text('Practice'));
    await tester.pumpAndSettle();
    expect(find.text('Timed'), findsNothing, reason: 'no mock exams in the app');
    await tester.tap(find.text('Start drill'));
    await tester.pumpAndSettle();
    expect(find.text('1 of 10'), findsOneWidget);
    expect(tester.widget<FilledButton>(find.widgetWithText(FilledButton, 'Check')).onPressed, isNull);
    for (var i = 0; i < 10; i++) {
      await answerAndCheck(tester);
      expect(find.text('Explanation'), findsOneWidget);
      await tester.tap(find.widgetWithText(FilledButton, i == 9 ? 'Finish' : 'Next'));
      await tester.pumpAndSettle();
    }
    expect(find.text('Drill results'), findsOneWidget);
    expect(find.textContaining('of 10 right'), findsOneWidget);
  });

  testWidgets('the question count can be changed', (tester) async {
    await pumpApp(tester);
    await tester.tap(find.text('Practice'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('20'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Start drill'));
    await tester.pumpAndSettle();
    expect(find.text('1 of 20'), findsOneWidget);
  });

  testWidgets('Profile switches the certification, with no sign-in', (tester) async {
    await pumpApp(tester);
    await tester.tap(find.text('Profile'));
    await tester.pumpAndSettle();
    expect(find.textContaining('Sign in'), findsNothing);
    await tester.tap(find.text('CCAR-P'));
    await tester.pumpAndSettle();
    expect(find.text('Your CCAR-P progress'.toUpperCase()), findsOneWidget);
  });

  testWidgets('Profile links to the privacy policy, terms and support, and says the app is independent', (
    tester,
  ) async {
    await pumpApp(tester);
    await tester.tap(find.text('Profile'));
    await tester.pumpAndSettle();
    final list = find.descendant(of: find.byType(ProfileScreen), matching: find.byType(Scrollable)).first;
    for (final text in ['Independent study app', 'Privacy policy', 'Terms of use', 'Support']) {
      await tester.scrollUntilVisible(find.text(text), 200, scrollable: list);
      expect(find.text(text), findsOneWidget);
    }
  });
}
