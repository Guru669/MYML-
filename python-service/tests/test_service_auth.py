import os
import unittest
from types import SimpleNamespace

os.environ["PYTHON_SERVICE_TOKEN"] = "test-service-token"
import main


class ServiceRequest:
    def __init__(self, path, token=None):
        self.url = SimpleNamespace(path=path)
        self.headers = {}
        if token is not None:
            self.headers["X-ML-Service-Token"] = token


async def continue_request(_request):
    return "allowed"


class ServiceAuthTests(unittest.IsolatedAsyncioTestCase):
    async def test_internal_routes_require_the_shared_token(self):
        response = await main.require_service_auth(
            ServiceRequest("/api/v1/training/algorithms"),
            continue_request,
        )
        self.assertEqual(response.status_code, 401)

    async def test_internal_routes_accept_the_shared_token(self):
        response = await main.require_service_auth(
            ServiceRequest("/api/v1/training/algorithms", "test-service-token"),
            continue_request,
        )
        self.assertEqual(response, "allowed")

    async def test_health_and_public_prediction_remain_accessible(self):
        health = await main.require_service_auth(ServiceRequest("/health"), continue_request)
        prediction = await main.require_service_auth(
            ServiceRequest("/api/v1/model/public/predict/model-id"),
            continue_request,
        )
        self.assertEqual(health, "allowed")
        self.assertEqual(prediction, "allowed")

    async def test_internal_routes_fail_closed_when_token_is_not_configured(self):
        original_token = os.environ.pop("PYTHON_SERVICE_TOKEN", None)
        try:
            response = await main.require_service_auth(
                ServiceRequest("/api/v1/training/algorithms"),
                continue_request,
            )
            self.assertEqual(response.status_code, 503)
        finally:
            if original_token is not None:
                os.environ["PYTHON_SERVICE_TOKEN"] = original_token


if __name__ == "__main__":
    unittest.main()
