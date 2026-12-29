import 'package:flutter/foundation.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:hive_flutter/hive_flutter.dart';
import 'package:timezone/data/latest_all.dart' as tzdata;
import 'package:timezone/timezone.dart' as tz;

import 'reminder_copy.dart';

/// Daily reminder service.
///
/// The previous implementation held a Dart [Timer] and, when it fired, called
/// debugPrint. Neither half worked: a Timer lives in the app process, so iOS
/// and Android kill it as soon as the app leaves the foreground, and printing
/// to the debug console reaches nobody. The mascot messages below were written
/// and had never been delivered to a single user.
///
/// These are handed to the OS scheduler instead, so they arrive whether or not
/// the app is running. Because a repeating schedule can only carry one payload,
/// the next [_horizonDays] days are queued individually with rotating copy and
/// topped back up on every launch — a learner who opens the app at all keeps a
/// full fortnight of reminders ahead of them.
class NotificationService {
  static final NotificationService _instance = NotificationService._internal();
  factory NotificationService() => _instance;
  NotificationService._internal();

  static const String _settingsBox = 'rheo_settings';
  static const String _notifEnabledKey = 'notifications_enabled';
  static const String _notifHourKey = 'notification_hour';
  static const String _notifMinuteKey = 'notification_minute';
  static const String _localeKey = 'reminder_locale';
  static const String _planFromKey = 'review_plan_from';
  static const String _planCountsKey = 'review_plan_counts';

  /// Notification ids are ours to allocate; this block is reserved for the
  /// daily reminders so cancelling them never touches anything else.
  static const int _idBase = 4200;
  static const int _horizonDays = 14;

  final FlutterLocalNotificationsPlugin _plugin =
      FlutterLocalNotificationsPlugin();

  bool _isInitialized = false;
  bool _pluginReady = false;
  bool _isEnabled = false;
  int _hour = 20; // Default: 8 PM
  int _minute = 0;
  Box? _box;

  String _locale = 'en';
  int _planFrom = 0;
  List<int> _planCounts = const [];

  static const AndroidNotificationDetails _androidDetails =
      AndroidNotificationDetails(
    'rheo_daily_reminder',
    'Günlük hatırlatma',
    channelDescription: 'Pratik yapmayı unutmaman için günlük hatırlatma',
    importance: Importance.defaultImportance,
    priority: Priority.defaultPriority,
  );

  static const NotificationDetails _details = NotificationDetails(
    android: _androidDetails,
    iOS: DarwinNotificationDetails(),
  );

  /// Initialize notification service
  Future<void> init() async {
    if (_isInitialized) return;

    try {
      _box = await Hive.openBox(_settingsBox);
      _isEnabled = _box?.get(_notifEnabledKey, defaultValue: false) ?? false;
      _hour = _box?.get(_notifHourKey, defaultValue: 20) ?? 20;
      _minute = _box?.get(_notifMinuteKey, defaultValue: 0) ?? 0;
      _locale = _box?.get(_localeKey, defaultValue: 'en') ?? 'en';
      _planFrom = _box?.get(_planFromKey, defaultValue: 0) ?? 0;
      _planCounts =
          List<int>.from(_box?.get(_planCountsKey, defaultValue: const <int>[]) ?? const <int>[]);
    } catch (e) {
      debugPrint('NotificationService settings load error: $e');
    }

    // The plugin has no web implementation; on web the service stays a no-op
    // rather than throwing on every call.
    if (!kIsWeb) {
      try {
        tzdata.initializeTimeZones();
        await _plugin.initialize(
          const InitializationSettings(
            android: AndroidInitializationSettings('@mipmap/ic_launcher'),
            iOS: DarwinInitializationSettings(
              // Asked for explicitly in requestPermissions() instead, so the
              // prompt appears when the learner opts in rather than on the
              // very first launch, where it is reliably declined.
              requestAlertPermission: false,
              requestBadgePermission: false,
              requestSoundPermission: false,
            ),
          ),
        );
        _pluginReady = true;
      } catch (e) {
        debugPrint('NotificationService plugin init error: $e');
      }
    }

    _isInitialized = true;
    // Re-queue on every launch: this is what keeps the rolling horizon full.
    if (_isEnabled) await _reschedule();
  }

  /// Ask the OS for permission. Returns whether reminders are now on.
  Future<bool> requestPermissions() async {
    if (!_pluginReady) return false;

    try {
      bool granted = false;
      if (defaultTargetPlatform == TargetPlatform.iOS ||
          defaultTargetPlatform == TargetPlatform.macOS) {
        granted = await _plugin
                .resolvePlatformSpecificImplementation<
                    IOSFlutterLocalNotificationsPlugin>()
                ?.requestPermissions(alert: true, badge: true, sound: true) ??
            false;
      } else if (defaultTargetPlatform == TargetPlatform.android) {
        final android = _plugin.resolvePlatformSpecificImplementation<
            AndroidFlutterLocalNotificationsPlugin>();
        // POST_NOTIFICATIONS is required from Android 13; older versions
        // return null here and are granted by manifest alone.
        granted = await android?.requestNotificationsPermission() ?? true;
      }

      if (!granted) return false;
      await setEnabled(true);
      return true;
    } catch (e) {
      debugPrint('Notification permission error: $e');
      return false;
    }
  }

  /// Enable/disable notifications
  Future<void> setEnabled(bool enabled) async {
    _isEnabled = enabled;
    try {
      await _box?.put(_notifEnabledKey, enabled);
    } catch (e) {
      debugPrint('NotificationService save error: $e');
    }
    if (enabled) {
      await _reschedule();
    } else {
      await cancelAll();
    }
  }

  /// Set reminder time
  Future<void> setReminderTime(int hour, int minute) async {
    _hour = hour;
    _minute = minute;
    try {
      await _box?.put(_notifHourKey, hour);
      await _box?.put(_notifMinuteKey, minute);
    } catch (e) {
      debugPrint('NotificationService save error: $e');
    }
    if (_isEnabled) await _reschedule();
  }

  /// Store the learner's review plan and re-queue reminders if it changed.
  Future<void> setReviewPlan(String locale, int from, List<int> counts) async {
    if (locale == _locale && from == _planFrom && listEquals(counts, _planCounts)) return;
    _locale = locale;
    _planFrom = from;
    _planCounts = counts;
    try {
      await _box?.put(_localeKey, locale);
      await _box?.put(_planFromKey, from);
      await _box?.put(_planCountsKey, counts);
    } catch (e) {
      debugPrint('NotificationService save error: $e');
    }
    if (_isEnabled) await _reschedule();
  }

  /// Queue the next [_horizonDays] reminders, each with its own message.
  Future<void> _reschedule() async {
    if (!_pluginReady) return;
    try {
      await _cancelScheduled();
      for (var day = 0; day < _horizonDays; day++) {
        final when = _nextOccurrence(day);
        final msg = reminderFor(when, day, _locale, _planFrom, _planCounts);
        await _plugin.zonedSchedule(
          _idBase + day,
          msg.title,
          msg.body,
          // An exact instant. The timezone package's own `local` is UTC until
          // someone sets it, which sent 20:00 reminders at 20:00 UTC.
          tz.TZDateTime.from(when, tz.UTC),
          _details,
          androidScheduleMode: AndroidScheduleMode.inexactAllowWhileIdle,
        );
      }
    } catch (e) {
      debugPrint('NotificationService schedule error: $e');
    }
  }

  /// The reminder time [dayOffset] days from the next one due. Today's slot is
  /// skipped once it has passed, so enabling reminders at 21:00 for a 20:00
  /// reminder does not fire one immediately.
  DateTime _nextOccurrence(int dayOffset) {
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day, _hour, _minute);
    final skip = today.isAfter(now) ? 0 : 1;
    return DateTime(now.year, now.month, now.day + skip + dayOffset, _hour, _minute);
  }

  Future<void> _cancelScheduled() async {
    for (var day = 0; day < _horizonDays; day++) {
      await _plugin.cancel(_idBase + day);
    }
  }

  /// Cancel all scheduled notifications
  Future<void> cancelAll() async {
    if (_pluginReady) {
      try {
        await _cancelScheduled();
      } catch (e) {
        debugPrint('NotificationService cancel error: $e');
      }
    }
    _isEnabled = false;
    try {
      await _box?.put(_notifEnabledKey, false);
    } catch (e) {
      debugPrint('NotificationService save error: $e');
    }
  }

  /// Check if notifications are enabled
  bool get isEnabled => _isEnabled;

  /// Get reminder hour
  int get hour => _hour;

  /// Get reminder minute
  int get minute => _minute;
}

/// Global instance
final notificationService = NotificationService();
