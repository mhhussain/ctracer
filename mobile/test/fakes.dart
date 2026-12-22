import 'dart:async';

import 'package:ctracer_mobile/data/exam_repository.dart';
import 'package:ctracer_mobile/models/attempt.dart';
import 'package:ctracer_mobile/services/auth_service.dart';
import 'package:ctracer_mobile/services/sync_service.dart';

class FakeAuth implements AuthService {
  final _ctrl = StreamController<AppUser?>.broadcast();
  AppUser? user;
  @override
  bool get available => true;
  @override
  AppUser? get currentUser => user;
  @override
  Stream<AppUser?> get changes => _ctrl.stream;
  @override
  Future<void> signIn(String email, String password) async {
    user = AppUser(uid: 'u1', email: email);
    _ctrl.add(user);
  }

  @override
  Future<void> signUp(String email, String password) => signIn(email, password);
  @override
  Future<void> sendPasswordReset(String email) async {}
  @override
  Future<void> signOut() async {
    user = null;
    _ctrl.add(null);
  }
}

class FakeSync implements SyncService {
  final pushedMocks = <Map<String, dynamic>>[];
  final remoteAttempts = <Map<String, dynamic>>[];
  final states = <String, Map<String, dynamic>>{};
  @override
  bool get available => true;
  @override
  Future<void> pushMock(String uid, Attempt attempt, ExamBundle bundle) async =>
      pushedMocks.add({...webAttemptRecord(attempt, bundle), 'id': attempt.id});
  @override
  Future<List<Map<String, dynamic>>> fetchAttempts(String uid) async => remoteAttempts;
  @override
  Future<void> pushState(String uid, String examId, Map<String, dynamic> state) async => states[examId] = state;
  @override
  Future<Map<String, dynamic>?> fetchState(String uid, String examId) async => states[examId];
}
