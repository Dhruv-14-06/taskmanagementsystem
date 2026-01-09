from django.shortcuts import render
from rest_framework.viewsets import ModelViewSet
from .models import Task
from rest_framework.permissions import IsAuthenticated
from .serializers import BulkTaskStatusUpdateSerializer, TaskReadSerializer, TaskWriteSerializer
from django_filters.rest_framework import DjangoFilterBackend
from .permissions import CanCreateTask, CanUpdateTask, TemporalAccessPermission
from .filters import TaskFilter
from .models import Tag
from .serializers import TagSerializer
from .throttles import ReadThrottle, WriteThrottle
from rest_framework.views import APIView
from rest_framework.response import Response
from django.db.models import Count, Avg, Q, F, ExpressionWrapper, DurationField
from django.utils import timezone
from django.db import transaction
# Create your views here.
class TaskViewSet(ModelViewSet):
    queryset = Task.objects.all()

    filter_backends = [DjangoFilterBackend]
    filterset_class = TaskFilter
    permission_classes = [
        IsAuthenticated,
        CanCreateTask,
        CanUpdateTask,
        TemporalAccessPermission
    ]
    def get_throttles(self):
        """
        Apply throttles dynamically based on HTTP method.
        GET, HEAD, OPTIONS -> ReadThrottle
        POST, PUT, PATCH, DELETE -> WriteThrottle
        """
        if self.request.method in ("GET", "HEAD", "OPTIONS"):
            return [ReadThrottle()]
        else:
            return [WriteThrottle()]
    def get_serializer_class(self):
        if self.action in ["list", "retrieve"]:
            return TaskReadSerializer
        return TaskWriteSerializer
    
class TagViewSet(ModelViewSet):
    queryset = Tag.objects.all()
    serializer_class = TagSerializer
    permission_classes = [IsAuthenticated]


class TaskAnalyticsView(APIView):
    permission_classes = [IsAuthenticated]
    serializer_class = []

    def get(self, request):
        user = request.user
        now = timezone.now()
        print("Generating analytics for user:", user.username)
        # -------------------
        # MY TASKS
        # -------------------
        my_tasks = Task.objects.filter(assigned_to=user)

        my_total = my_tasks.count()
        print("My Total Tasks:", my_total)

        my_by_status = (
            my_tasks.values("status")
            .annotate(count=Count("id"))
        )
        print("My Tasks by Status:", my_by_status)

        overdue_count = my_tasks.filter(
            deadline__lt=now,
            status__in=["pending", "in_progress", "blocked"]
        ).count()

        completed_tasks = my_tasks.filter(status="completed")

        avg_completion = completed_tasks.aggregate(
            avg_hours=Avg("actual_hours")
        )["avg_hours"] or 0

        # -------------------
        # TEAM TASKS
        # -------------------
        team_tasks = Task.objects.filter(
            created_by=user
        ).exclude(assigned_to=user)

        team_total = team_tasks.count()

        blocked_tasks_needing_attention = team_tasks.filter(
            status="blocked"
        ).values("id", "title", "assigned_to__username", "priority")

        priority_distribution = (
            team_tasks.values("priority")
            .annotate(count=Count("id"))
        )

        # -------------------
        # EFFICIENCY SCORE
        # -------------------
        completed_on_time = completed_tasks.filter(
            actual_hours__lte=F("estimated_hours")
        ).count()

        total_completed = completed_tasks.count()

        if total_completed == 0:
            efficiency_score = 0
        else:
            base_efficiency = completed_on_time / total_completed

            ratio_bonus = (
                1.2 if completed_tasks.filter(
                    actual_hours__lte=F("estimated_hours")
                ).exists()
                else 0.8
            )

            efficiency_score = round(base_efficiency * ratio_bonus * 100, 2)

        # -------------------
        # RESPONSE
        # -------------------
        print("Efficiency Score:", efficiency_score)
        return Response({
            "my_tasks": {
                "total": my_total,
                "by_status": {
                    item["status"]: item["count"]
                    for item in my_by_status
                },
                "overdue_count": overdue_count,
                "avg_completion_time": f"{round(avg_completion, 2)} hours",
            },
            "team_tasks": {
                "total": team_total,
                "blocked_tasks_needing_attention": list(blocked_tasks_needing_attention),
                "priority_distribution": {
                    item["priority"]: item["count"]
                    for item in priority_distribution
                },
            },
            "efficiency_score": efficiency_score
        }, status=200)

class BulkTaskUpdateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = BulkTaskStatusUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        tasks = serializer.validated_data["tasks"]
        new_status = serializer.validated_data["status"]
        parents_to_block = serializer.validated_data.get("parents_to_block", [])

        with transaction.atomic():
            tasks.update(status=new_status)

            if parents_to_block:
                parents_to_block.update(status=Task.Status.BLOCKED)

        return Response({
            "message": "Bulk update successful",
            "updated_count": tasks.count()
        })
