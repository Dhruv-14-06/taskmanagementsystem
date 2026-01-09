import csv
from datetime import timedelta

from django.contrib import admin, messages
from django.http import HttpResponse
from django.shortcuts import render
from django.utils import timezone
from django.utils.html import format_html
from django.db.models import F

from .models import Task, Tag
from accounts.models import User

class TasksNeedingAttentionFilter(admin.SimpleListFilter):
    title = "Tasks Needing Attention"
    parameter_name = "needing_attention"

    def lookups(self, request, model_admin):
        return (("yes", "Yes"),)

    def queryset(self, request, queryset):
        if self.value() == "yes":
            three_days_ago = timezone.now() - timedelta(days=3)
            return queryset.filter(
                status=Task.Status.BLOCKED
            ) | queryset.filter(
                deadline__lt=three_days_ago
            ) | queryset.filter(
                actual_hours__gt=F("estimated_hours") * 1.5
            )
        return queryset

@admin.register(Task)
class TaskAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "title",
        "status_colored",
        "priority",
        "assigned_to",
        "created_by",
        "deadline",
    )

    list_filter = (
        TasksNeedingAttentionFilter,   # ✅ custom filter
        "status",
        "priority",
        "assigned_to",
    )

    search_fields = (
        "title",
        "description",
        "assigned_to__username",
        "created_by__username",
    )

    actions = ["generate_weekly_report", "reassign_tasks"]

    def status_colored(self, obj):
        color_map = {
            Task.Status.PENDING: "orange",
            Task.Status.IN_PROGRESS: "blue",
            Task.Status.COMPLETED: "green",
            Task.Status.BLOCKED: "red",
        }
        color = color_map.get(obj.status, "black")

        return format_html(
            '<strong style="color:{};">{}</strong>',
            color,
            obj.status.replace("_", " ").title(),
        )

    status_colored.short_description = "Status"

    @admin.action(description="Generate Weekly Report")
    def generate_weekly_report(self, request, queryset):
        response = HttpResponse(content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="weekly_task_report.csv"'

        writer = csv.writer(response)
        writer.writerow([
            "ID", "Title", "Status", "Priority",
            "Assigned To", "Created By",
            "Deadline", "Estimated Hours", "Actual Hours"
        ])

        for task in queryset:
            writer.writerow([
                task.id,
                task.title,
                task.status,
                task.priority,
                task.assigned_to.username if task.assigned_to else "",
                task.created_by.username if task.created_by else "",
                task.deadline,
                task.estimated_hours,
                task.actual_hours,
            ])

        self.message_user(
            request,
            f"Weekly report generated for {queryset.count()} tasks.",
            messages.SUCCESS,
        )
        return response

    @admin.action(description="Reassign Tasks")
    def reassign_tasks(self, request, queryset):
        from django import forms

        class ReassignForm(forms.Form):
            new_user = forms.ModelChoiceField(
                queryset=User.objects.all(),
                label="Reassign to user",
            )

        if request.POST.get("apply"):
            form = ReassignForm(request.POST)
            if form.is_valid():
                new_user = form.cleaned_data["new_user"]

                active_tasks = Task.objects.filter(
                    assigned_to=new_user,
                    status__in=[
                        Task.Status.PENDING,
                        Task.Status.IN_PROGRESS,
                        Task.Status.BLOCKED,
                    ],
                ).count()

                if active_tasks > 10:
                    self.message_user(
                        request,
                        f"⚠ {new_user.username} already has {active_tasks} active tasks.",
                        level=messages.WARNING,
                    )

                queryset.update(assigned_to=new_user)

                self.message_user(
                    request,
                    f"{queryset.count()} tasks reassigned to {new_user.username}.",
                    messages.SUCCESS,
                )
                return None

        form = ReassignForm()

        return render(
            request,
            "admin/reassign_tasks.html",
            {
                "tasks": queryset,
                "form": form,
                "title": "Reassign Selected Tasks",
            },
        )
