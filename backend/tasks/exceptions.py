from rest_framework.views import exception_handler


def custom_exception_handler(exc, context):
    response = exception_handler(exc, context)

    if hasattr(exc, "wait") and response:
        response["X-Write-Available-In"] = str(exc.wait)

    return response
