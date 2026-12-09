import hashlib
import tempfile
import unittest
from pathlib import Path

from core.marketplace_integrity import hash_model_artifact


class MarketplaceIntegrityTests(unittest.TestCase):
    def test_hashes_storage_file_without_loading_it(self):
        with tempfile.TemporaryDirectory() as temporary_directory:
            storage = Path(temporary_directory) / "models"
            storage.mkdir()
            artifact = storage / "model.pkl"
            artifact.write_bytes(b"opaque model bytes")

            result = hash_model_artifact(str(artifact), storage)

            self.assertEqual(result["sha256"], hashlib.sha256(b"opaque model bytes").hexdigest())
            self.assertEqual(result["sizeBytes"], len(b"opaque model bytes"))

    def test_remote_url_is_reduced_to_a_local_storage_basename(self):
        with tempfile.TemporaryDirectory() as temporary_directory:
            storage = Path(temporary_directory) / "models"
            storage.mkdir()
            artifact = storage / "model.pkl"
            artifact.write_bytes(b"local bytes")

            result = hash_model_artifact("https://example.invalid/artifacts/model.pkl", storage)

            self.assertEqual(result["sizeBytes"], len(b"local bytes"))
            self.assertEqual(result["sha256"], hashlib.sha256(b"local bytes").hexdigest())

    def test_path_outside_model_storage_is_never_read(self):
        with tempfile.TemporaryDirectory() as temporary_directory:
            root = Path(temporary_directory)
            storage = root / "models"
            storage.mkdir()
            outside = root / "outside.pkl"
            outside.write_bytes(b"must remain inaccessible")

            with self.assertRaisesRegex(ValueError, "not found"):
                hash_model_artifact(str(outside), storage)


if __name__ == "__main__":
    unittest.main()
