# Heart Disease Prediction

[Open the live app on Vercel](https://heart-disease-prediction-app-topaz.vercel.app/)

This project trains and evaluates binary classifiers on the Cleveland heart disease dataset and serves a tuned random forest through a React and TypeScript web app. Enter the 13 features in the form to see the model's predicted class.

## Dataset and training

The Cleveland subset contains 303 records with 13 features, including age, resting blood pressure, serum cholesterol, maximum exercise heart rate, and coded test results. The notebook maps the original target of 0 to class 0 and targets 1–4 to class 1. [UCI Heart Disease dataset](https://doi.org/10.24432/C52P4X)

The [training notebook](heart_disease_prediction.ipynb) explores the feature distributions, splits the data into 242 training records and 61 test records with a fixed seed of 42, and fits the preprocessing and classifier together in a scikit-learn pipeline.

- **Numeric features** use median imputation followed by standardization. For each feature, the pipeline computes $z = (x - \\mu) / \\sigma$, where $x$ is the value after imputation and $\\mu$ and $\\sigma$ are the fitted mean and scale.
- **Categorical features** use most-frequent-value imputation and retain their original numeric codes. The pipeline learns imputation and scaling statistics from the training data, including within each cross-validation fold.

## Model math

### Logistic regression

For preprocessed features $\\mathbf{z}$, logistic regression computes the linear score $s = \\mathbf{w}^{\\mathsf{T}}\\mathbf{z} + b$ and maps it to a class-1 probability with the sigmoid $p = 1 / (1 + e^{-s})$. Fitting adjusts the weights and intercept to minimize binary log loss with an L2 penalty on the weights. The model chooses the class with the higher estimated probability.

### Random forest

The forest trains decision trees on bootstrap samples and considers a random subset of features at each split. A tree chooses splits that reduce Gini impurity, $G = 1 - \\sum_{k=0}^{1} p_k^2$, where $p_k$ is the fraction of samples in class $k$ at a node. The reduction is the parent's impurity minus the sample-weighted average impurity of its children.

At inference, each tree follows feature thresholds to a leaf. If $p_t$ is the class-1 fraction at the reached leaf of tree $t$, the forest's class-1 score is the average:

$$
\\bar{p} = \\frac{1}{T} \\sum_{t=1}^{T} p_t
$$

The app returns class 1 when the class-1 score exceeds the class-0 score. Ties return class 0.

### Tuning and results

The notebook uses five-fold grid search over tree count, maximum depth, and minimum samples required to split a node. It selects by mean recall, $TP / (TP + FN)$, the fraction of actual positives the model identifies. The winning settings were 200 trees, no maximum depth, and a minimum of two samples to split, with **76.58% mean cross-validation recall**.

Test accuracy is the fraction of correct predictions on the 61 held-out records.

| Model | Test accuracy | Correct predictions |
| --- | ---: | ---: |
| Logistic regression | 88.52% | 54 / 61 |
| Baseline random forest | 85.25% | 52 / 61 |
| Tuned random forest (deployed) | 86.89% | 53 / 61 |

Logistic regression had the highest test accuracy in this split. The results describe one small historical dataset. Use the app as an educational demo.

## How the app works

| File | Role |
| --- | --- |
| [heart_disease_prediction.ipynb](heart_disease_prediction.ipynb) | Data exploration, model training, evaluation, and fitted pipeline export |
| [export_model.py](export_model.py) | Converts the tuned joblib pipeline into JSON with fitted preprocessing statistics and tree nodes |
| [fields.json](fields.json) | Defines the form fields, units, and accepted category values |
| [client/main.tsx](client/main.tsx) | Renders the React form and displays the prediction |
| [api/predict.js](api/predict.js) | Validates the form submitted as JSON to `POST /api/predict` |
| [model/predict.mjs](model/predict.mjs) | Applies fitted preprocessing and traverses the trees in `model/forest.json` |
| [vercel.json](vercel.json) | Sets the Vite build command and output directory for Vercel |

Vercel serves the compiled frontend and the prediction endpoint. The API runs inference in Node.js using the checked-in model export, so running the app requires no Python environment.

## Run locally

Use Node.js 24 and npm. From the repository root, run:

```bash
npm install
npm run build
npm start
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000).

To retrain the model, install the notebook dependencies in a Python environment and run the notebook from the repository root. It reads a local `processed.cleveland.data` file when available and otherwise downloads it from UCI. After training, run the export script in the same environment to regenerate `model/forest.json`.

```bash
python -m pip install jupyter pandas numpy matplotlib seaborn scikit-learn joblib certifi
jupyter notebook heart_disease_prediction.ipynb
# After running the notebook cells
python export_model.py
```
