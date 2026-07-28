# core/visualization/chart_builder.py
def build_confusion_matrix_chart_data(confusion_matrix: list):
    return {"matrix": confusion_matrix, "labels": list(range(len(confusion_matrix)))}

def build_roc_chart_data(roc_curve: dict):
    return {"fpr": roc_curve["fpr"], "tpr": roc_curve["tpr"]}

def build_accuracy_trend_chart_data(models_data: list):
    return [{"name": m["name"], "accuracy": m["accuracy"], "date": m["created_at"]} for m in models_data]
