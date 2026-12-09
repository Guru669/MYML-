import unittest
from unittest.mock import patch

import numpy as np
import pandas as pd

from core.fairness import run_fairness_evaluation


class ProbabilityModel:
    classes_ = np.array([0, 1])

    def predict(self, features):
        return (features["value"].to_numpy() >= 10).astype(int)

    def predict_proba(self, features):
        probability = np.clip(features["value"].to_numpy() / 19, 0, 1)
        return np.column_stack((1 - probability, probability))


class FairnessTests(unittest.TestCase):
    def setUp(self):
        self.frame = pd.DataFrame({
            "value": list(range(20)),
            "group": ["A"] * 10 + ["B"] * 8 + ["C"] * 2,
            "target": [0] * 10 + [1] * 10,
        })
        self.loader_patch = patch("core.fairness.loader.load", return_value=self.frame)
        self.model_patch = patch(
            "core.fairness.model_storage.load",
            return_value=(ProbabilityModel(), {
                "task_type": "classification",
                "feature_names": ["value"],
            }),
        )
        self.loader_patch.start()
        self.model_patch.start()
        self.addCleanup(self.loader_patch.stop)
        self.addCleanup(self.model_patch.stop)

    def test_binary_groups_report_suppressed_small_groups_and_candidate_results(self):
        result = run_fairness_evaluation(
            "owned-model.pkl",
            "owned-data.csv",
            "target",
            "group",
            min_group_size=5,
            positive_label="1",
            threshold=0.8,
        )

        self.assertEqual(result["taskType"], "classification")
        self.assertEqual(result["sampleCount"], 20)
        self.assertIsNotNone(result["after"])
        small_group = next(group for group in result["before"]["groups"] if group["group"] == "C")
        self.assertTrue(small_group["suppressed"])
        self.assertIsNone(small_group["metrics"])
        self.assertIn("selectionRateGap", result["before"]["disparities"])
        self.assertTrue(any("not changed or deployed" in warning for warning in result["warnings"]))

    def test_invalid_columns_and_minimum_group_size_are_rejected(self):
        with self.assertRaisesRegex(ValueError, "was not found"):
            run_fairness_evaluation(
                "owned-model.pkl",
                "owned-data.csv",
                "missing",
                "group",
            )
        with self.assertRaisesRegex(ValueError, "minGroupSize"):
            run_fairness_evaluation(
                "owned-model.pkl",
                "owned-data.csv",
                "target",
                "group",
                min_group_size=1,
            )

    def test_multiclass_models_are_explicitly_unsupported(self):
        frame = self.frame.copy()
        frame["target"] = [index % 3 for index in range(len(frame))]
        with patch("core.fairness.loader.load", return_value=frame):
            with self.assertRaisesRegex(ValueError, "binary classification"):
                run_fairness_evaluation(
                    "owned-model.pkl",
                    "owned-data.csv",
                    "target",
                    "group",
                )

    def test_missing_group_values_are_reported_as_one_group_without_disparity_claim(self):
        frame = self.frame.copy()
        frame["group"] = None
        with patch("core.fairness.loader.load", return_value=frame):
            result = run_fairness_evaluation(
                "owned-model.pkl",
                "owned-data.csv",
                "target",
                "group",
            )

        self.assertEqual(result["before"]["groups"][0]["group"], "(missing)")
        self.assertIsNone(result["before"]["disparities"]["selectionRateGap"])
        self.assertTrue(any("Fewer than two groups" in warning for warning in result["warnings"]))


if __name__ == "__main__":
    unittest.main()
