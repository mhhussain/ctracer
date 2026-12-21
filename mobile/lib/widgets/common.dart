import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';

import '../data/exam_repository.dart';
import '../engine/scoring.dart';
import '../theme.dart';

/// Small coloured tag with a domain's short name, e.g. "D2 Tools & MCP".
class DomainChip extends StatelessWidget {
  const DomainChip({super.key, required this.bundle, required this.domainId, this.long = false});
  final ExamBundle bundle;
  final String domainId;
  final bool long;

  @override
  Widget build(BuildContext context) {
    final d = bundle.content.domain(domainId);
    final color = domainColor(d?.color ?? '');
    final label = d == null ? domainId.toUpperCase() : 'D${d.number}${long ? ' ${d.short}' : ''}';
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.14),
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: color.withValues(alpha: 0.4)),
      ),
      child: Text(
        label,
        style: TextStyle(color: color, fontSize: 12, fontWeight: FontWeight.w600),
      ),
    );
  }
}

class SectionTitle extends StatelessWidget {
  const SectionTitle(this.text, {super.key, this.trailing});
  final String text;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.fromLTRB(16, 20, 16, 8),
    child: Row(
      children: [
        Expanded(
          child: Text(
            text.toUpperCase(),
            style: Theme.of(context).textTheme.labelMedium?.copyWith(
              letterSpacing: 1.1,
              color: Theme.of(context).colorScheme.onSurfaceVariant,
            ),
          ),
        ),
        ?trailing,
      ],
    ),
  );
}

/// A list of short points with a leading marker.
class Bullets extends StatelessWidget {
  const Bullets(this.items, {super.key, this.icon = Icons.circle, this.color, this.iconSize = 6});
  final List<String> items;
  final IconData icon;
  final Color? color;
  final double iconSize;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      for (final t in items)
        Padding(
          padding: const EdgeInsets.only(bottom: 8),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              SizedBox(
                width: 22,
                child: Padding(
                  padding: EdgeInsets.only(top: iconSize < 10 ? 7 : 2),
                  child: Icon(icon, size: iconSize, color: color ?? Theme.of(context).colorScheme.primary),
                ),
              ),
              Expanded(child: Text(t, style: Theme.of(context).textTheme.bodyMedium)),
            ],
          ),
        ),
    ],
  );
}

/// Scaled score ring with the pass mark.
class ScoreRing extends StatelessWidget {
  const ScoreRing({super.key, required this.scaled, required this.max, required this.pass, this.size = 132});
  final int scaled;
  final int max;
  final int pass;
  final double size;

  @override
  Widget build(BuildContext context) {
    final ok = scaled >= pass;
    final color = ok ? const Color(0xFF34D399) : const Color(0xFFF87171);
    return SizedBox(
      width: size,
      height: size,
      child: CustomPaint(
        painter: _RingPainter(scaled / max, pass / max, color, Theme.of(context).colorScheme.outlineVariant),
        child: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text('$scaled', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
              Text(
                ok ? 'Pass' : 'Below $pass',
                style: TextStyle(color: color, fontWeight: FontWeight.w600),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _RingPainter extends CustomPainter {
  _RingPainter(this.value, this.passMark, this.color, this.track);
  final double value;
  final double passMark;
  final Color color;
  final Color track;

  @override
  void paint(Canvas canvas, Size size) {
    final rect = Offset.zero & size;
    final stroke = size.width * 0.08;
    final r = rect.deflate(stroke / 2);
    canvas.drawArc(
      r,
      0,
      math.pi * 2,
      false,
      Paint()
        ..color = track.withValues(alpha: 0.4)
        ..style = PaintingStyle.stroke
        ..strokeWidth = stroke,
    );
    canvas.drawArc(
      r,
      -math.pi / 2,
      math.pi * 2 * value.clamp(0, 1),
      false,
      Paint()
        ..color = color
        ..style = PaintingStyle.stroke
        ..strokeCap = StrokeCap.round
        ..strokeWidth = stroke,
    );
    final a = -math.pi / 2 + math.pi * 2 * passMark;
    final c = size.center(Offset.zero);
    final inner = r.width / 2 - stroke;
    final outer = r.width / 2 + stroke;
    canvas.drawLine(
      c + Offset(math.cos(a) * inner, math.sin(a) * inner),
      c + Offset(math.cos(a) * outer, math.sin(a) * outer),
      Paint()
        ..color = Colors.white70
        ..strokeWidth = 2,
    );
  }

  @override
  bool shouldRepaint(_RingPainter old) => old.value != value || old.color != color;
}

/// One bar per domain: share answered correctly.
class DomainBars extends StatelessWidget {
  const DomainBars({super.key, required this.bundle, required this.perDomain});
  final ExamBundle bundle;
  final Map<String, Tally> perDomain;

  @override
  Widget build(BuildContext context) => Column(
    children: [
      for (final d in bundle.content.domains)
        if ((perDomain[d.id]?.total ?? 0) > 0)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 6),
            child: Row(
              children: [
                SizedBox(width: 120, child: Text('D${d.number} ${d.short}', overflow: TextOverflow.ellipsis)),
                Expanded(
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(4),
                    child: LinearProgressIndicator(
                      minHeight: 8,
                      value: perDomain[d.id]!.correct / perDomain[d.id]!.total,
                      color: domainColor(d.color),
                      backgroundColor: Theme.of(context).colorScheme.outlineVariant.withValues(alpha: 0.3),
                    ),
                  ),
                ),
                const SizedBox(width: 10),
                SizedBox(
                  width: 44,
                  child: Text('${perDomain[d.id]!.correct}/${perDomain[d.id]!.total}', textAlign: TextAlign.end),
                ),
              ],
            ),
          ),
    ],
  );
}

class LockBadge extends StatelessWidget {
  const LockBadge({super.key});

  @override
  Widget build(BuildContext context) =>
      Icon(Icons.lock_outline, size: 18, color: Theme.of(context).colorScheme.onSurfaceVariant);
}

class EmptyNote extends StatelessWidget {
  const EmptyNote(this.text, {super.key});
  final String text;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.all(24),
    child: Text(
      text,
      textAlign: TextAlign.center,
      style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant),
    ),
  );
}

String formatDate(int ms) {
  final d = DateTime.fromMillisecondsSinceEpoch(ms);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return '${months[d.month - 1]} ${d.day}, ${d.year}';
}

String formatClock(int ms) {
  final total = (ms / 1000).ceil();
  final h = total ~/ 3600;
  final m = (total % 3600) ~/ 60;
  final s = total % 60;
  String two(int n) => n.toString().padLeft(2, '0');
  return h > 0 ? '$h:${two(m)}:${two(s)}' : '${two(m)}:${two(s)}';
}
