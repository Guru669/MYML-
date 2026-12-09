import unittest
from unittest.mock import patch

import pandas as pd

from core.stress_testing import run_stress_test


class ThresholdModel:
    def predict(self, features):
        return (features["value"].to_numpy() > 5).astype(int)


class StressTestingTests(unittest.TestCase):
    def setUp(self):
        self.frame = pd.DataFrame({
            "value": list(range(10)),
            "target": [0] * 6 + [1] * 4,
        })
        self.patches = [
            patch("core.stress_testing.loader.load", return_value=self.frame),
            patch(
                "core.stress_testing.model_storage.load",
                return_value=(ThresholdModel(), {
                    "task_type": "classification",
                    "feature_names": ["value"],
                }),
            ),
        ]
        for item in self.patches:
            item.start()
            self.addCleanup(item.stop)

    def test_scenarios_are_measured_and_repeatable(self):
        scenarios = [
            {"kind": "gaussian_noise", "severity": 0.1, "column": None},
            {"kind": "feature_shuffle", "severity": 0.5, "column": "value"},
        ]
        first = run_stress_test("owned-model.pkl", "owned-data.csv", "target", scenarios, 19, 2)
        second = run_stress_test("owned-model.pkl", "owned-data.csv", "target", scenarios, 19, 2)

        self.assertEqual(first, second)
        self.assertEqual(first["baselineMetrics"]["accuracy"], 1.0)
        self.assertEqual(first["sampleCount"], 10)
        self.assertEqual(first["scenarios"][0]["metrics"]["accuracy"]["baseline"], 1.0)
        self.assertTrue(any("holdout" in warning for warning in first["warnings"]))

    def test_invalid_target_and_scenario_are_rejected(self):
        with self.assertRaisesRegex(ValueError, "Target column"):
            run_stress_test(
                "owned-model.pkl",
                "owned-data.csv",
                "missing",
                [{"kind": "gaussian_noise", "severity": 0.1}],
                1,
            )
        with self.assertRaisesRegex(ValueError, "Unsupported stress scenario"):
            run_stress_test(
                "owned-model.pkl",
                "owned-data.csv",
                "target",
                [{"kind": "arbitrary", "severity": 0.1}],
                1,
            )

    def test_unsupported_model_task_is_rejected(self):
        with patch(
            "core.stress_testing.model_storage.load",
            return_value=(ThresholdModel(), {"task_type": "clustering", "feature_names": ["value"]}),
        ):
            with self.assertRaisesRegex(ValueError, "classification and regression"):
                run_stress_test(
                    "owned-model.pkl",
                    "owned-data.csv",
                    "target",
                    [{"kind": "gaussian_noise", "severity": 0.1}],
                    1,
                )


if __name__ == "__main__":
    unittest.main()
