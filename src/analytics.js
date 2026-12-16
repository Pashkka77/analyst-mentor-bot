import {topics} from './questions.js';

const DAY = 86400000;
export const moscowDay = time => new Date(time + 3 * 3600000).toISOString().slice(0, 10);
const fresh = () => ({version:1, started:0, completed:0, early:0, answered:0, correct:0, unknown:0, scoreSum:0, lastSeen:0, days:{}, topics:{}});
const day = (a, time) => a.days[moscowDay(time)] ??= {started:0, completed:0, early:0, active:0};
function answer(a, item) {
  a.answered++;
  const correct = item.choice === item.question.correct;
  if (correct) a.correct++;
  if (item.choice === -1) a.unknown++;
  const topic = a.topics[item.question.topic] ??= {answered:0, correct:0};
  topic.answered++;
  if (correct) topic.correct++;
}
function finish(a, session, time) {
  if (session.answers.length === session.ids.length) {
    a.completed++;
    a.scoreSum += 100 * session.answers.filter(x => x.choice === x.question.correct).length / session.ids.length;
    day(a, time).completed++;
  } else {
    a.early++;
    day(a, time).early++;
  }
}
export function initialAnalytics(state, now = Date.now()) {
  if (state?.analytics?.version === 1) return structuredClone(state.analytics);
  const a = fresh();
  for (const session of state?.history ?? []) {
    a.started++;
    day(a, session.startedAt || now).started++;
    for (const item of session.answers) answer(a, item);
    finish(a, session, session.completedAt || now);
  }
  if (state?.session) {
    a.started++;
    day(a, state.session.startedAt || now).started++;
    for (const item of state.session.answers) answer(a, item);
  }
  // Activity before this feature was introduced cannot be reconstructed reliably.
  return a;
}
export function trackAnalytics(before, after, action, now) {
  if (action === 'delete:confirm') { after.deleted = true; return after; }
  const a = initialAnalytics(before, now);
  const previous = before?.session, current = after.session;
  if (!previous && current) { a.started++; day(a, now).started++; }
  if (previous && current?.id === previous.id) {
    for (const item of current.answers.slice(previous.answers.length)) answer(a, item);
  }
  if (previous && !current) {
    const completed = after.history.at(-1);
    if (completed?.id === previous.id) finish(a, completed, now);
  }
  a.lastSeen = now;
  day(a, now).active = 1;
  const cutoff = moscowDay(now - 89 * DAY);
  for (const key of Object.keys(a.days)) if (key < cutoff) delete a.days[key];
  after.analytics = a;
  delete after.deleted;
  return after;
}
export function adminReport(total, periods, topicRows, now) {
  const n = value => Number(value || 0);
  const percent = (value, count) => count ? Math.round(100 * value / count) + '%' : '—';
  const themeLines = topicRows.map(row => {
    const data = typeof row.value === 'string' ? JSON.parse(row.value) : row.value;
    return (topics[row.key] || row.key) + ': ' + data.correct + '/' + data.answered + ' · ' + percent(data.correct, data.answered);
  });
  return '📊 Статистика бота\n' + new Date(now).toLocaleString('ru-RU', {timeZone:'Europe/Moscow'}) + ' МСК\n\n' +
    '👥 Пользователей: ' + n(total.users) + '\n' +
    'Начали хотя бы один тест: ' + n(total.learners) + '\n' +
    'Прошли хотя бы один тест полностью: ' + n(total.graduates) + '\n\n' +
    '🧩 Начато тестов: ' + n(total.started) + '\n' +
    '🏁 Пройдено полностью: ' + n(total.completed) + '\n' +
    'Досрочно завершено: ' + n(total.early) + '\n' +
    'Незавершённых сейчас: ' + n(total.open) + ' (на паузе: ' + n(total.paused) + ')\n' +
    'Доля полных прохождений от начатых: ' + percent(n(total.completed), n(total.started)) + '\n' +
    'Средний результат полного теста: ' + (n(total.completed) ? Math.round(n(total.scoreSum) / n(total.completed)) + '%' : '—') + '\n\n' +
    '📅 Сегодня / последние 7 дней (МСК)\n' +
    'Активных пользователей: ' + n(periods.activeToday) + ' / ' + n(periods.activeWeek) + '\n' +
    'Начато тестов: ' + n(periods.startedToday) + ' / ' + n(periods.startedWeek) + '\n' +
    'Полных прохождений: ' + n(periods.completedToday) + ' / ' + n(periods.completedWeek) + '\n' +
    'Досрочных завершений: ' + n(periods.earlyToday) + ' / ' + n(periods.earlyWeek) + '\n\n' +
    '✍️ Ответов: ' + n(total.answered) + '\n' +
    'Верных: ' + n(total.correct) + ' · ' + percent(n(total.correct), n(total.answered)) + '\n' +
    '«Не знаю»: ' + n(total.unknown) + '\n\n' +
    '📚 Верные ответы по темам\n' + (themeLines.join('\n') || 'Ответов пока нет.') + '\n\n' +
    'Полный тест — все вопросы отвечены и открыт результат. Повторные тесты считаются отдельно, люди — один раз.\n' +
    'Включены твои прохождения. Удалённые данные исключаются. Старые тесты учтены в пределах сохранённой истории; активность отслеживается с подключения статистики.';
}
