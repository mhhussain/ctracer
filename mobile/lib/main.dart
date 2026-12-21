import 'package:firebase_core/firebase_core.dart';
import 'package:material_ui/material_ui.dart';

import 'app.dart';
import 'config/env.dart';
import 'data/exam_repository.dart';
import 'services/auth_service.dart';
import 'services/local_store.dart';
import 'services/purchase_service.dart';
import 'services/sync_service.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final store = await LocalStore.open();

  AuthService auth = NoAuthService();
  SyncService sync = NoSyncService();
  final options = Env.firebaseOptions;
  if (options != null) {
    try {
      await Firebase.initializeApp(options: options);
      auth = FirebaseAuthService();
      sync = FirestoreSyncService();
    } catch (e) {
      debugPrint('Firebase not available, running local-only: $e');
    }
  }

  final purchases = Env.revenueCatKey.isEmpty
      ? UnavailablePurchaseService()
      : RevenueCatPurchaseService(Env.revenueCatKey);

  runApp(CtracerApp(store: store, repository: ExamRepository(), auth: auth, sync: sync, purchases: purchases));
}
