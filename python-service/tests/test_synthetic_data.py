import base64
import unittest
from unittest.mock import patch

import pandas as pd
from openpyxl import load_workbook

from core.synthetic_data import analyze_dataset, export_xlsx, generate_dataset


class SyntheticDataTests(unittest.TestCase):
    def setUp(self):
        self.frame = pd.DataFrame({
            "age": [20, 25, 30, 35, 40],
            "segment": ["a", "a", "b", "b", "b"],
            "optional": [1.0, 2.0, None, 4.0, 5.0],
        })
        self.loader_patch = patch("core.synthetic_data.loader.load", return_value=self.frame)
        self.loader_patch.start()
        self.addCleanup(self.loader_patch.stop)

    def test_analysis_reports_source_profile_and_privacy_limitations(self):
        analysis = analyze_dataset("owned-dataset.csv")

        self.assertEqual(analysis["rowCount"], 5)
        self.assertEqual(analysis["columns"][0]["name"], "age")
        self.assertEqual(analysis["columns"][2]["missingCount"], 1)
        self.assertTrue(any("not differential privacy" in item for item in analysis["limitations"]))

    def test_generation_is_deterministic_and_bounded(self):
        first = generate_dataset("owned-dataset.csv", 20, 17)
        second = generate_dataset("owned-dataset.csv", 20, 17)

        self.assertEqual(first["rows"], second["rows"])
        self.assertEqual(first["rowCount"], 20)
        self.assertEqual(first["seed"], 17)
        self.assertEqual(first["method"], "independent_marginal_sampling")
        self.assertIn("distributionMetrics", first)

    def test_generation_rejects_out_of_range_size_and_high_cardinality(self):
        with self.assertRaisesRegex(ValueError, "rowCount"):
            generate_dataset("owned-dataset.csv", 501, 1)

        high_cardinality = pd.DataFrame({"customer": [f"customer-{i}" for i in range(120)]})
        with patch("core.synthetic_data.loader.load", return_value=high_cardinality):
            with self.assertRaisesRegex(ValueError, "distinct categories"):
                generate_dataset("owned-dataset.csv", 5, 1)

    def test_excel_export_escapes_spreadsheet_formulas(self):
        content = export_xlsx(["label"], [{"label": "=SUM(A1:A2)"}])
        workbook = load_workbook(
            __import__("io").BytesIO(base64.b64decode(content)),
            read_only=True,
            data_only=False,
        )

        self.assertEqual(workbook.active["A2"].value, "'=SUM(A1:A2)")


if __name__ == "__main__":
    unittest.main()
