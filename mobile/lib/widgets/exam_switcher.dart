import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../state/exam_state.dart';

/// App bar title that shows the current certification and lets the user switch.
class ExamSwitcher extends StatelessWidget {
  const ExamSwitcher({super.key, this.suffix});
  final String? suffix;

  @override
  Widget build(BuildContext context) {
    final exams = context.watch<ExamState>();
    final current = exams.bundle!.blueprint;
    return PopupMenuButton<String>(
      tooltip: 'Switch certification',
      onSelected: (id) => exams.select(id),
      itemBuilder: (_) => [
        for (final e in exams.exams)
          CheckedPopupMenuItem(
            value: e.examId,
            checked: e.examId == current.examId,
            child: Text('${e.code} · ${e.name}'),
          ),
      ],
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Flexible(
            child: Text(suffix == null ? current.code : '${current.code} · $suffix', overflow: TextOverflow.ellipsis),
          ),
          const Icon(Icons.arrow_drop_down),
        ],
      ),
    );
  }
}
