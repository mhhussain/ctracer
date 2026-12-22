import 'package:material_ui/material_ui.dart';

import 'app.dart';
import 'data/exam_repository.dart';
import 'services/local_store.dart';

/// Everything ships inside the app: the questions, study material and flash cards are bundled
/// assets and progress stays on the device. There is no backend and no sign-in.
Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final store = await LocalStore.open();
  runApp(CtracerApp(store: store, repository: ExamRepository()));
}
