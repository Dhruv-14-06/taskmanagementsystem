RATE_LIMITS = {
    "DEVELOPER": {
        "read": (100, 3600),
        "write": (20, 3600),
    },
    "MANAGER": {
        "read": (200, 3600),
        "write": (50, 3600),
    },
    "AUDITOR": {
        "read": None,
        "write": (0, 3600),
    },
}
