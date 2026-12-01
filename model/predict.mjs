import model from './forest.json' with { type: 'json' }

export function predict(values) {
  // Scikit-learn converts preprocessed features to float32 before traversing trees.
  const features = [
    ...model.numeric.map(([name, median, mean, scale]) => Math.fround(((values[name] ?? median) - mean) / scale)),
    ...model.categorical.map(([name, mode]) => Math.fround(values[name] ?? mode)),
  ]
  let positive = 0
  let negative = 0
  for (const tree of model.trees) {
    let node = tree[0]
    while (Array.isArray(node)) {
      const [feature, threshold, left, right] = node
      node = tree[features[feature] <= threshold ? left : right]
    }
    positive += node
    negative += 1 - node
  }
  return { prediction: positive > negative ? 1 : 0 }
}
