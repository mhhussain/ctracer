import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:purchases_flutter/purchases_flutter.dart';

import '../config/access.dart';

enum PurchaseOutcome { unlocked, cancelled, pending, failed, unavailable }

/// The one-time unlock. App Store and Google Play take the payment; RevenueCat checks
/// the receipt on its servers and tells the app whether the user owns the unlock.
abstract class PurchaseService {
  /// False when the build has no store key, so nothing can be bought.
  bool get available;
  Future<void> init({String? userId});

  /// Ties purchases to the Firebase account, so the unlock follows the user to a new phone.
  Future<void> identify(String? userId);
  Future<bool> isUnlocked();

  /// The store's price label for the unlock, e.g. "$4.99", or null if the store didn't say.
  Future<String?> priceLabel();
  Future<PurchaseOutcome> buyUnlock();
  Future<bool> restore();
  Stream<bool> get changes;
}

/// Used when no store key is set (CI, local builds). Nothing can be bought.
class UnavailablePurchaseService implements PurchaseService {
  @override
  bool get available => false;
  @override
  Future<void> init({String? userId}) async {}
  @override
  Future<void> identify(String? userId) async {}
  @override
  Future<bool> isUnlocked() async => false;
  @override
  Future<String?> priceLabel() async => null;
  @override
  Future<PurchaseOutcome> buyUnlock() async => PurchaseOutcome.unavailable;
  @override
  Future<bool> restore() async => false;
  @override
  Stream<bool> get changes => const Stream.empty();
}

class RevenueCatPurchaseService implements PurchaseService {
  RevenueCatPurchaseService(this.apiKey);
  final String apiKey;
  final _changes = StreamController<bool>.broadcast();
  bool _configured = false;

  @override
  bool get available => true;

  static bool _owns(CustomerInfo info) => info.entitlements.active.containsKey(Access.entitlementId);

  @override
  Future<void> init({String? userId}) async {
    if (_configured) return;
    if (kDebugMode) await Purchases.setLogLevel(LogLevel.debug);
    final config = PurchasesConfiguration(apiKey)..appUserID = userId;
    await Purchases.configure(config);
    Purchases.addCustomerInfoUpdateListener((info) => _changes.add(_owns(info)));
    _configured = true;
  }

  @override
  Future<void> identify(String? userId) async {
    if (!_configured) return;
    if (userId == null) {
      if (!await Purchases.isAnonymous) await Purchases.logOut();
    } else {
      final result = await Purchases.logIn(userId);
      _changes.add(_owns(result.customerInfo));
    }
  }

  @override
  Future<bool> isUnlocked() async => _owns(await Purchases.getCustomerInfo());

  Future<Package?> _package() async {
    final offering = (await Purchases.getOfferings()).current;
    if (offering == null) return null;
    return offering.lifetime ?? (offering.availablePackages.isEmpty ? null : offering.availablePackages.first);
  }

  @override
  Future<String?> priceLabel() async {
    try {
      return (await _package())?.storeProduct.priceString;
    } catch (_) {
      return null;
    }
  }

  @override
  Future<PurchaseOutcome> buyUnlock() async {
    try {
      final package = await _package();
      if (package == null) return PurchaseOutcome.unavailable;
      final result = await Purchases.purchase(PurchaseParams.package(package));
      return _owns(result.customerInfo) ? PurchaseOutcome.unlocked : PurchaseOutcome.failed;
    } on PlatformException catch (e) {
      return switch (PurchasesErrorHelper.getErrorCode(e)) {
        PurchasesErrorCode.purchaseCancelledError => PurchaseOutcome.cancelled,
        PurchasesErrorCode.paymentPendingError => PurchaseOutcome.pending,
        _ => PurchaseOutcome.failed,
      };
    }
  }

  @override
  Future<bool> restore() async => _owns(await Purchases.restorePurchases());

  @override
  Stream<bool> get changes => _changes.stream;
}
