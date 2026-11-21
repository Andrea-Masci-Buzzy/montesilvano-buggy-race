const KEY = "mbp_scores_v1";

const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
};

export const getScores = (levelId) => read()[levelId] || [];
export const bestScore = (levelId) => (getScores(levelId)[0] || {}).score || 0;
export const qualifies = (levelId, score) => score > 0 && (getScores(levelId).length < 5 || score > getScores(levelId)[4].score);

export function addScore(levelId, entry) {
  const all = read();
  const list = [...(all[levelId] || []), { ...entry, date: new Date().toISOString() }];
  list.sort((a, b) => b.score - a.score);
  all[levelId] = list.slice(0, 5);
  localStorage.setItem(KEY, JSON.stringify(all));
  return all[levelId];
}
