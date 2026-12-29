import 'package:flutter_test/flutter_test.dart';
import 'package:rheo_app/logic/reminder_copy.dart';

void main() {
  final from = DateTime(2026, 12, 30).millisecondsSinceEpoch;

  test('names the questions waiting on that day, in the learner language', () {
    expect(reminderFor(DateTime(2026, 12, 31, 20), 0, 'tr', from, [0, 3]).body,
        'Takıldığın 3 soru hazır.');
    expect(reminderFor(DateTime(2026, 12, 31, 20), 0, 'en', from, [0, 1]).body,
        '1 question you missed is ready.');
  });

  test('falls back to general copy with nothing due or an old plan', () {
    expect(reminderFor(DateTime(2026, 12, 30, 20), 0, 'en', from, [0, 3]).body,
        'A short lesson is ready.');
    expect(reminderFor(DateTime(2027, 3, 1, 20), 1, 'tr', from, [0, 3]).title,
        '🦦 Ne yazdırır?');
  });
}
