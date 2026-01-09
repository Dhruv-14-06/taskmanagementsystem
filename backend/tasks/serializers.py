from rest_framework import serializers
from .models import Tag, Task, TaskHistory
from django.utils.timezone import now

class TagSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tag
        fields = ["id", "name"]
        read_only_fields = ["id"]

class TaskReadSerializer(serializers.ModelSerializer):
    created_by = serializers.StringRelatedField()
    assigned_to = serializers.StringRelatedField()
    parent_task = serializers.StringRelatedField()
    tags = TagSerializer(many=True, read_only=True)

    class Meta:
        model = Task
        fields = [
            "id",
            "title",
            "description",
            "status",
            "priority",
            "assigned_to",
            "created_by",
            "parent_task",
            "estimated_hours",
            "actual_hours",
            "deadline",
            "tags",
            "priority_escalated",
            "created_at",
        ]

class TaskWriteSerializer(serializers.ModelSerializer):

    tags = serializers.PrimaryKeyRelatedField(
        queryset=Tag.objects.all(),
        many=True,
        required=False
    )
    class Meta:
        model = Task
        fields = [
            "title",
            "description",
            "status",
            "priority",
            "assigned_to",
            "parent_task",
            "estimated_hours",
            "actual_hours",
            "deadline",
            "tags",
        ]

    def create(self, validated_data):
        tags = validated_data.pop("tags", [])
        task = Task.objects.create(
            created_by=self.context["request"].user,
            **validated_data
        )
        task.tags.set(tags)
        return task
    
    def update(self, instance, validated_data):
        old_status = instance.status
        new_status = validated_data.get("status", old_status)

        # -------- Requirement #1A --------
        # Parent marked as COMPLETED
        if (
            instance.parent_task is None
            and old_status != Task.Status.COMPLETED
            and new_status == Task.Status.COMPLETED
        ):
            children = instance.subtasks.all()

            # If any child is blocked or in progress → error
            invalid_children = children.filter(
                status__in=[
                    Task.Status.IN_PROGRESS,
                    Task.Status.BLOCKED,
                ]
            )

            if invalid_children.exists():
                raise serializers.ValidationError(
                    "Cannot complete parent task while child tasks are blocked or in progress."
                )

            # Auto-complete pending children
            pending_children = children.filter(status=Task.Status.PENDING)

            for child in pending_children:
                child.status = Task.Status.COMPLETED
                child.save()

                TaskHistory.objects.create(
                    task=child,
                    action="Auto-completed due to parent completion",
                )

            TaskHistory.objects.create(
                task=instance,
                action="Parent task marked completed (cascade applied)",
            )

        # -------- Requirement #1B --------
        # Child marked as BLOCKED → parent becomes BLOCKED
        if (
            instance.parent_task
            and old_status != Task.Status.BLOCKED
            and new_status == Task.Status.BLOCKED
        ):
            parent = instance.parent_task
            parent.status = Task.Status.BLOCKED
            parent.save()

            TaskHistory.objects.create(
                task=parent,
                action="Parent task auto-blocked due to child task",
            )

        return super().update(instance, validated_data)
    
    def validate(self, attrs):
        estimated = attrs.get("estimated_hours")
        actual = attrs.get("actual_hours")
        deadline = attrs.get("deadline")
        status = attrs.get("status")

        if estimated and actual and actual > estimated:
            raise serializers.ValidationError(
                "Actual hours cannot exceed estimated hours."
            )

        if deadline and deadline < now():
            raise serializers.ValidationError(
                "Deadline cannot be in the past."
            )

        if status == Task.Status.COMPLETED and actual is None:
            raise serializers.ValidationError(
                "Actual hours must be provided when task is completed."
            )

        return attrs


class BulkTaskStatusUpdateSerializer(serializers.Serializer):
    task_ids = serializers.ListField(
        child=serializers.IntegerField(),
        allow_empty=False
    )
    status = serializers.ChoiceField(
        choices=Task.Status.choices
    )

    def validate(self, attrs):
        task_ids = attrs["task_ids"]
        new_status = attrs["status"]

        tasks = Task.objects.filter(id__in=task_ids)

        if tasks.count() != len(task_ids):
            raise serializers.ValidationError("One or more tasks not found.")

        # -----------------------------
        # PARENT → CHILD RULES
        # -----------------------------
        if new_status == Task.Status.COMPLETED:
            children = Task.objects.filter(parent_task__in=tasks)

            invalid_children = children.filter(
                status__in=[
                    Task.Status.IN_PROGRESS,
                    Task.Status.BLOCKED
                ]
            )

            if invalid_children.exists():
                raise serializers.ValidationError(
                    "Cannot complete parent tasks while child tasks are in progress or blocked."
                )

        # -----------------------------
        # CHILD → PARENT RULE
        # -----------------------------
        if new_status == Task.Status.BLOCKED:
            parents = Task.objects.filter(
                id__in=tasks.values_list("parent_task_id", flat=True)
            )

            attrs["parents_to_block"] = parents

        attrs["tasks"] = tasks
        return attrs
