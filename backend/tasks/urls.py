from django.urls import path
from rest_framework.routers import DefaultRouter
from .views import BulkTaskUpdateView, TagViewSet, TaskAnalyticsView, TaskViewSet

router = DefaultRouter()
router.register("tasks", TaskViewSet, basename="tasks")
router.register("tags", TagViewSet, basename="tags")

urlpatterns = [
    path("tasks/analytics/", TaskAnalyticsView.as_view(), name="task-analytics"),
    path("tasks/bulk-update/", BulkTaskUpdateView.as_view(), name="task-bulk-update"),
]

urlpatterns += router.urls