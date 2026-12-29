/// Reminder text. Every line must be true whenever it is delivered: it names
/// only features the app has, and counts only questions the learner missed.
class ReminderMessage {
  final String title;
  final String body;
  const ReminderMessage(this.title, this.body);
}

const _general = {
  'tr': [
    ReminderMessage('🦦 Bir parça kod okuyalım mı?', 'Kısa bir ders hazır.'),
    ReminderMessage('🦦 Ne yazdırır?', 'Çalıştırmadan tahmin et, sonra kontrol et.'),
    ReminderMessage('🦦 Hata avı', 'Kısa bir kod parçasında hatayı bulabilir misin?'),
  ],
  'en': [
    ReminderMessage('🦦 Read a little code?', 'A short lesson is ready.'),
    ReminderMessage('🦦 What does it print?', 'Predict it first, then check.'),
    ReminderMessage('🦦 Bug hunt', 'Can you spot the bug in a short snippet?'),
  ],
};

/// The message for a reminder at local time [when]. [counts] holds how many
/// missed questions wait on each day, starting at local midnight [from] (ms).
ReminderMessage reminderFor(
    DateTime when, int rotation, String locale, int from, List<int> counts) {
  final tr = locale == 'tr';
  final start = DateTime.fromMillisecondsSinceEpoch(from);
  final day = DateTime.utc(when.year, when.month, when.day)
      .difference(DateTime.utc(start.year, start.month, start.day))
      .inDays;
  final waiting = day >= 0 && day < counts.length ? counts[day] : 0;
  if (waiting > 0) {
    if (tr) {
      return ReminderMessage('🦦 Tekrar zamanı',
          waiting == 1 ? 'Takıldığın 1 soru hazır.' : 'Takıldığın $waiting soru hazır.');
    }
    return ReminderMessage('🦦 Time to review',
        waiting == 1 ? '1 question you missed is ready.' : '$waiting questions you missed are ready.');
  }
  final list = _general[tr ? 'tr' : 'en']!;
  return list[rotation % list.length];
}
