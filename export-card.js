/**
 * High-resolution HTML5 Canvas renderer for monthly parent schedule images.
 * Produces a 2x Retina (2400px wide) PNG tailored for Zalo / Messenger / print.
 */
(function (global) {
  const THEMES = {
    emerald: {
      headerStart: '#0f766e',
      headerEnd: '#115e59',
      accent: '#0f766e',
      accentSoft: '#ccfbf1',
      accentLight: '#f0fdfa',
      border: '#cbd5e1'
    },
    indigo: {
      headerStart: '#3730a3',
      headerEnd: '#4f46e5',
      accent: '#4338ca',
      accentSoft: '#e0e7ff',
      accentLight: '#eef2ff',
      border: '#cbd5e1'
    },
    amber: {
      headerStart: '#9a3412',
      headerEnd: '#ea580c',
      accent: '#c2410c',
      accentSoft: '#ffedd5',
      accentLight: '#fff7ed',
      border: '#fed7aa'
    },
    slate: {
      headerStart: '#0f172a',
      headerEnd: '#334155',
      accent: '#1e293b',
      accentSoft: '#e2e8f0',
      accentLight: '#f8fafc',
      border: '#cbd5e1'
    }
  };

  const STATUS_STYLE = {
    scheduled: { label: 'Lịch học', short: 'Lịch học', bg: '#dbeafe', fg: '#1d4ed8', dot: '#2563eb' },
    completed: { label: 'Đã học', short: '✓ Đã học', bg: '#dcfce7', fg: '#15803d', dot: '#16a34a' },
    makeup: { label: 'Học bù', short: '★ Học bù', bg: '#ede9fe', fg: '#6d28d9', dot: '#7c3aed' },
    absent_excused: { label: 'Nghỉ phép', short: '✕ Nghỉ phép', bg: '#fee2e2', fg: '#b91c1c', dot: '#ef4444' },
    absent_unexcused: { label: 'Nghỉ KP', short: '✕ Nghỉ KP', bg: '#fee2e2', fg: '#991b1b', dot: '#dc2626' }
  };

  function formatVND(num) {
    return new Intl.NumberFormat('vi-VN').format(num || 0) + ' đ';
  }

  function roundRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function truncateText(ctx, text, maxWidth) {
    if (!text) return '';
    if (ctx.measureText(text).width <= maxWidth) return text;
    let t = text;
    while (t.length > 1 && ctx.measureText(t + '…').width > maxWidth) {
      t = t.slice(0, -1);
    }
    return t + '…';
  }

  function wrapText(ctx, text, maxWidth) {
    if (!text) return [];
    const paragraphs = String(text).split('\n');
    const lines = [];
    for (const para of paragraphs) {
      const words = para.split(/\s+/).filter(Boolean);
      if (words.length === 0) {
        lines.push('');
        continue;
      }
      let current = words[0];
      for (let i = 1; i < words.length; i++) {
        const test = current + ' ' + words[i];
        if (ctx.measureText(test).width <= maxWidth) {
          current = test;
        } else {
          lines.push(current);
          current = words[i];
        }
      }
      lines.push(current);
    }
    return lines;
  }

  function getMonthMatrix(year, month) {
    // month is 0-indexed (0 = Jan)
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    // Monday = 0 ... Sunday = 6
    const startOffset = (firstDay.getDay() + 6) % 7;
    const totalDays = lastDay.getDate();
    const totalCells = Math.ceil((startOffset + totalDays) / 7) * 7;
    const weeks = [];
    let currentWeek = [];

    for (let i = 0; i < totalCells; i++) {
      const dayNum = i - startOffset + 1;
      const cellDate = new Date(year, month, dayNum);
      const y = cellDate.getFullYear();
      const m = String(cellDate.getMonth() + 1).padStart(2, '0');
      const d = String(cellDate.getDate()).padStart(2, '0');
      currentWeek.push({
        dateStr: `${y}-${m}-${d}`,
        day: cellDate.getDate(),
        inMonth: cellDate.getMonth() === month
      });
      if (currentWeek.length === 7) {
        weeks.push(currentWeek);
        currentWeek = [];
      }
    }
    return weeks;
  }

  function renderParentScheduleCard(canvas, options) {
    const {
      student,
      sessions,
      year,
      month,
      tutorName,
      tutorPhone,
      parentNote,
      themeKey = 'emerald',
      showTuition = true,
      showNotes = true,
      showLegend = true
    } = options;

    const theme = THEMES[themeKey] || THEMES.emerald;
    const SCALE = 2;
    const W = 1200;
    const PAD = 42;
    const CONTENT_W = W - PAD * 2;
    const FONT = '"Be Vietnam Pro", "Segoe UI", Roboto, Arial, sans-serif';

    // Map sessions by date
    const byDate = {};
    const sortedSessions = [...sessions].sort((a, b) =>
      (a.date + a.startTime).localeCompare(b.date + b.startTime)
    );
    for (const s of sortedSessions) {
      if (!byDate[s.date]) byDate[s.date] = [];
      byDate[s.date].push(s);
    }

    // Compute stats
    const totalCount = sortedSessions.length;
    const completedCount = sortedSessions.filter(s => s.status === 'completed').length;
    const scheduledCount = sortedSessions.filter(s => s.status === 'scheduled').length;
    const makeupCount = sortedSessions.filter(s => s.status === 'makeup').length;
    const absentCount = sortedSessions.filter(
      s => s.status === 'absent_excused' || s.status === 'absent_unexcused'
    ).length;
    const billableCount = sortedSessions.filter(
      s => s.status === 'completed' || s.status === 'makeup' || s.status === 'scheduled'
    ).length;
    const completedFee = sortedSessions.filter(
      s => s.status === 'completed' || s.status === 'makeup'
    ).length * (Number(student.feePerSession) || 0);
    const totalFee = billableCount * (Number(student.feePerSession) || 0);

    // Calendar geometry
    const weeks = getMonthMatrix(year, month);
    const maxEventsInCell = Math.max(
      1,
      ...Object.values(byDate).map(arr => arr.length)
    );
    const CELL_H = Math.max(106, 40 + maxEventsInCell * 52);
    const HEADER_H = 164;
    const STATS_H = 92;
    const CAL_HEADER_H = 40;
    const CAL_BODY_H = weeks.length * CELL_H;
    const LEGEND_H = showLegend ? 44 : 0;

    // Measure notes section height
    const notedSessions = showNotes
      ? sortedSessions.filter(s => (s.topic && s.topic.trim()) || (s.note && s.note.trim()))
      : [];
    const NOTES_HEADER_H = notedSessions.length > 0 ? 44 : 0;
    const NOTES_ROW_H = 38;
    const NOTES_SECTION_H = notedSessions.length > 0 ? NOTES_HEADER_H + notedSessions.length * NOTES_ROW_H + 22 : 0;

    // Measure parent note box height
    const tempCtx = canvas.getContext('2d');
    tempCtx.font = `500 15px ${FONT}`;
    const noteLines = parentNote && parentNote.trim()
      ? wrapText(tempCtx, parentNote.trim(), CONTENT_W - 44)
      : [];
    const PARENT_NOTE_H = noteLines.length > 0 ? 52 + noteLines.length * 23 + 16 : 0;

    const FOOTER_H = 60;
    const GAP = 22;

    const H =
      HEADER_H +
      GAP +
      STATS_H +
      GAP +
      CAL_HEADER_H +
      CAL_BODY_H +
      (showLegend ? 16 + LEGEND_H : 0) +
      (NOTES_SECTION_H > 0 ? GAP + NOTES_SECTION_H : 0) +
      (PARENT_NOTE_H > 0 ? GAP + PARENT_NOTE_H : 0) +
      GAP +
      FOOTER_H;

    canvas.width = W * SCALE;
    canvas.height = H * SCALE;

    const ctx = canvas.getContext('2d');
    ctx.scale(SCALE, SCALE);

    // Background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    // 1. Header Banner
    const grad = ctx.createLinearGradient(0, 0, W, HEADER_H);
    grad.addColorStop(0, theme.headerStart);
    grad.addColorStop(1, theme.headerEnd);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, HEADER_H);

    // Decorative subtle circles in header
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.beginPath();
    ctx.arc(W - 90, 20, 130, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(W - 240, HEADER_H + 10, 95, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Top small pill
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(ctx, PAD, 24, 240, 28, 14);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 12.5px ${FONT}`;
    ctx.fillText('LỊCH HỌC & THEO DÕI HÀNG THÁNG', PAD + 14, 42);

    // Student Name
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 32px ${FONT}`;
    ctx.fillText(student.name || 'Học sinh', PAD, 94);

    // Parent & Subject line
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = `500 15.5px ${FONT}`;
    const subParts = [];
    if (student.grade) subParts.push(student.grade);
    if (student.subject) subParts.push(`Môn: ${student.subject}`);
    if (student.parentName) subParts.push(`Phụ huynh: ${student.parentName}`);
    ctx.fillText(subParts.join('   •   '), PAD, 126);

    // Month badge on right
    const monthBadgeW = 240;
    const monthBadgeH = 88;
    const monthBadgeX = W - PAD - monthBadgeW;
    const monthBadgeY = 38;
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    roundRect(ctx, monthBadgeX, monthBadgeY, monthBadgeW, monthBadgeH, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText('THÁNG THEO DÕI', monthBadgeX + monthBadgeW / 2, monthBadgeY + 30);
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 28px ${FONT}`;
    ctx.fillText(`Tháng ${month + 1}/${year}`, monthBadgeX + monthBadgeW / 2, monthBadgeY + 66);
    ctx.textAlign = 'left';

    // 2. KPI Summary Cards
    let y = HEADER_H + GAP;
    const stats = [
      { label: 'Tổng buổi tháng', value: `${totalCount} buổi`, sub: `${scheduledCount} buổi sắp tới`, color: theme.accent, bg: theme.accentLight },
      { label: 'Đã hoàn thành', value: `${completedCount} buổi`, sub: totalCount ? `${Math.round((completedCount / totalCount) * 100)}% tiến độ` : 'Chưa có buổi', color: '#15803d', bg: '#f0fdf4' },
      { label: 'Học bù / Nghỉ', value: `${makeupCount} bù • ${absentCount} nghỉ`, sub: absentCount === 0 ? 'Chuyên cần tốt' : 'Cần theo dõi', color: '#b45309', bg: '#fffbeb' }
    ];
    if (showTuition) {
      stats.push({
        label: 'Học phí tháng',
        value: formatVND(totalFee),
        sub: `Đã dạy: ${formatVND(completedFee)}`,
        color: '#0f172a',
        bg: '#f8fafc'
      });
    }

    const cardGap = 14;
    const cardW = (CONTENT_W - cardGap * (stats.length - 1)) / stats.length;
    stats.forEach((st, idx) => {
      const cx = PAD + idx * (cardW + cardGap);
      ctx.fillStyle = st.bg;
      roundRect(ctx, cx, y, cardW, STATS_H, 12);
      ctx.fill();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#64748b';
      ctx.font = `600 12.5px ${FONT}`;
      ctx.fillText(st.label, cx + 16, y + 26);

      ctx.fillStyle = st.color;
      ctx.font = `800 22px ${FONT}`;
      ctx.fillText(truncateText(ctx, st.value, cardW - 32), cx + 16, y + 56);

      ctx.fillStyle = '#64748b';
      ctx.font = `500 12px ${FONT}`;
      ctx.fillText(truncateText(ctx, st.sub, cardW - 32), cx + 16, y + 78);
    });

    // 3. Calendar Grid
    y += STATS_H + GAP;
    const colW = CONTENT_W / 7;
    const dayNames = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];

    // Outer calendar container border
    ctx.save();
    roundRect(ctx, PAD, y, CONTENT_W, CAL_HEADER_H + CAL_BODY_H, 14);
    ctx.clip();

    // Weekday header row
    ctx.fillStyle = theme.accentLight;
    ctx.fillRect(PAD, y, CONTENT_W, CAL_HEADER_H);

    dayNames.forEach((dn, idx) => {
      const cx = PAD + idx * colW;
      ctx.fillStyle = idx === 6 ? '#dc2626' : theme.accent;
      ctx.font = `700 13.5px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(dn.toUpperCase(), cx + colW / 2, y + 25);
    });
    ctx.textAlign = 'left';

    // Horizontal line under weekday header
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(PAD, y + CAL_HEADER_H);
    ctx.lineTo(PAD + CONTENT_W, y + CAL_HEADER_H);
    ctx.stroke();

    // Weeks and days
    weeks.forEach((week, wIdx) => {
      const rowY = y + CAL_HEADER_H + wIdx * CELL_H;
      week.forEach((cell, dIdx) => {
        const cellX = PAD + dIdx * colW;
        // Cell background
        if (!cell.inMonth) {
          ctx.fillStyle = '#f8fafc';
        } else if (dIdx === 6) {
          ctx.fillStyle = '#fffafa';
        } else {
          ctx.fillStyle = '#ffffff';
        }
        ctx.fillRect(cellX, rowY, colW, CELL_H);

        // Cell grid lines
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1;
        ctx.strokeRect(cellX, rowY, colW, CELL_H);

        // Day number
        const events = cell.inMonth ? (byDate[cell.dateStr] || []) : [];
        if (events.length > 0 && cell.inMonth) {
          ctx.fillStyle = theme.accentSoft;
          roundRect(ctx, cellX + 8, rowY + 7, 26, 24, 12);
          ctx.fill();
          ctx.fillStyle = theme.accent;
          ctx.font = `800 13px ${FONT}`;
          ctx.textAlign = 'center';
          ctx.fillText(String(cell.day), cellX + 21, rowY + 23);
          ctx.textAlign = 'left';
        } else {
          ctx.fillStyle = cell.inMonth ? (dIdx === 6 ? '#dc2626' : '#334155') : '#cbd5e1';
          ctx.font = `700 13px ${FONT}`;
          ctx.fillText(String(cell.day), cellX + 12, rowY + 23);
        }

        // Session pills inside cell
        events.forEach((ev, eIdx) => {
          const st = STATUS_STYLE[ev.status] || STATUS_STYLE.scheduled;
          const pillX = cellX + 7;
          const pillY = rowY + 36 + eIdx * 50;
          const pillW = colW - 14;
          const pillH = 44;

          ctx.fillStyle = st.bg;
          roundRect(ctx, pillX, pillY, pillW, pillH, 8);
          ctx.fill();

          // Left accent bar
          ctx.fillStyle = st.dot;
          roundRect(ctx, pillX, pillY, 4, pillH, 2);
          ctx.fill();

          // Time line
          ctx.fillStyle = '#0f172a';
          ctx.font = `700 12px ${FONT}`;
          ctx.fillText(`${ev.startTime}–${ev.endTime}`, pillX + 10, pillY + 17);

          // Status or topic line
          ctx.fillStyle = st.fg;
          ctx.font = `600 11px ${FONT}`;
          const line2 = ev.topic && ev.topic.trim() ? `${st.short} • ${ev.topic.trim()}` : st.short;
          ctx.fillText(truncateText(ctx, line2, pillW - 14), pillX + 10, pillY + 35);
        });
      });
    });

    ctx.restore();

    // Outer rounded border for calendar
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.2;
    roundRect(ctx, PAD, y, CONTENT_W, CAL_HEADER_H + CAL_BODY_H, 14);
    ctx.stroke();

    y += CAL_HEADER_H + CAL_BODY_H;

    // 4. Legend
    if (showLegend) {
      y += 16;
      ctx.fillStyle = '#f8fafc';
      roundRect(ctx, PAD, y, CONTENT_W, LEGEND_H, 10);
      ctx.fill();

      const legendItems = [
        { label: 'Đã lên lịch', color: '#2563eb' },
        { label: 'Đã học (Hoàn thành)', color: '#16a34a' },
        { label: 'Buổi học bù', color: '#7c3aed' },
        { label: 'Nghỉ học', color: '#ef4444' }
      ];
      let lx = PAD + 20;
      ctx.font = `600 13px ${FONT}`;
      ctx.fillStyle = '#475569';
      ctx.fillText('Chú thích:', lx, y + 27);
      lx += 92;

      legendItems.forEach(item => {
        ctx.fillStyle = item.color;
        ctx.beginPath();
        ctx.arc(lx, y + 22, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#334155';
        ctx.fillText(item.label, lx + 12, y + 27);
        lx += ctx.measureText(item.label).width + 44;
      });

      y += LEGEND_H;
    }

    // 5. Detailed Notes Table (optional)
    if (NOTES_SECTION_H > 0) {
      y += GAP;
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, PAD, y, CONTENT_W, NOTES_SECTION_H, 12);
      ctx.fill();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = theme.accent;
      ctx.font = `800 14.5px ${FONT}`;
      ctx.fillText('GHI CHÚ NỘI DUNG & NHẬN XÉT CÁC BUỔI HỌC', PAD + 18, y + 29);

      let ny = y + NOTES_HEADER_H;
      notedSessions.forEach((s, idx) => {
        if (idx % 2 === 0) {
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(PAD + 1, ny, CONTENT_W - 2, NOTES_ROW_H);
        }
        const st = STATUS_STYLE[s.status] || STATUS_STYLE.scheduled;
        const [yy, mm, dd] = s.date.split('-');
        ctx.fillStyle = '#0f172a';
        ctx.font = `700 13px ${FONT}`;
        ctx.fillText(`${dd}/${mm} (${s.startTime})`, PAD + 18, ny + 24);

        // Status pill
        ctx.fillStyle = st.bg;
        roundRect(ctx, PAD + 148, ny + 8, 92, 22, 11);
        ctx.fill();
        ctx.fillStyle = st.fg;
        ctx.font = `700 11px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText(st.label, PAD + 194, ny + 23);
        ctx.textAlign = 'left';

        // Topic + Note
        const detail = [s.topic, s.note].filter(Boolean).join(' — ');
        ctx.fillStyle = '#334155';
        ctx.font = `500 13px ${FONT}`;
        ctx.fillText(truncateText(ctx, detail, CONTENT_W - 275), PAD + 256, ny + 24);

        ny += NOTES_ROW_H;
      });

      y += NOTES_SECTION_H;
    }

    // 6. Parent Note Box
    if (PARENT_NOTE_H > 0) {
      y += GAP;
      ctx.fillStyle = theme.accentLight;
      roundRect(ctx, PAD, y, CONTENT_W, PARENT_NOTE_H, 12);
      ctx.fill();
      ctx.strokeStyle = theme.accentSoft;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = theme.accent;
      ctx.font = `800 13.5px ${FONT}`;
      ctx.fillText('LỜI NHẮN CỦA GIA SƯ GỬI PHỤ HUYNH', PAD + 20, y + 28);

      ctx.fillStyle = '#1e293b';
      ctx.font = `500 15px ${FONT}`;
      noteLines.forEach((line, idx) => {
        ctx.fillText(line, PAD + 20, y + 54 + idx * 23);
      });

      y += PARENT_NOTE_H;
    }

    // 7. Footer
    y += GAP;
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(PAD, y);
    ctx.lineTo(W - PAD, y);
    ctx.stroke();

    ctx.fillStyle = '#475569';
    ctx.font = `700 13.5px ${FONT}`;
    const tutorText = [tutorName || 'Gia sư phụ trách', tutorPhone ? `Liên hệ / Zalo: ${tutorPhone}` : '']
      .filter(Boolean)
      .join('   •   ');
    ctx.fillText(tutorText, PAD, y + 34);

    const now = new Date();
    const dateStamp = `Xuất ngày ${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#94a3b8';
    ctx.font = `500 12.5px ${FONT}`;
    ctx.fillText(dateStamp, W - PAD, y + 34);
    ctx.textAlign = 'left';

    return { width: canvas.width, height: canvas.height };
  }

  global.ParentCardExporter = {
    renderParentScheduleCard
  };
})(window);
