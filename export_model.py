"""Export the fitted Cleveland pipeline for Node inference."""
import json
from pathlib import Path

from joblib import load

root = Path(__file__).resolve().parent
pipeline = load(root / "heart_disease_model_tuned.joblib")
preprocessor, forest = pipeline["preprocessor"], pipeline["classifier"]
numeric = preprocessor.named_transformers_["num"]
categorical = preprocessor.named_transformers_["cat"]
scaler = numeric["scaler"]

trees = []
for estimator in forest.estimators_:
    tree = estimator.tree_
    trees.append([
        [int(feature), float(threshold), int(left), int(right)] if left != -1
        else float(value[0][1] / value[0].sum())
        for feature, threshold, left, right, value in zip(
            tree.feature, tree.threshold, tree.children_left, tree.children_right, tree.value
        )
    ])

(root / "model" / "forest.json").write_text(json.dumps({
    "numeric": [
        [name, float(median), float(mean), float(scale)]
        for name, median, mean, scale in zip(
            preprocessor.transformers_[0][2], numeric["imputer"].statistics_,
            scaler.mean_, scaler.scale_,
        )
    ],
    "categorical": [
        [name, float(mode)]
        for name, mode in zip(preprocessor.transformers_[1][2], categorical["imputer"].statistics_)
    ],
    "trees": trees,
}, separators=(",", ":"), allow_nan=False) + "\n", encoding="utf-8")
