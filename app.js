(() => {
  const STORAGE_KEY = 'lich_gia_su_state_v1';

  const STUDENT_COLORS = [
    '#0f766e', '#2563eb', '#7c3aed', '#db2777',
    '#ea580c', '#ca8a04', '#16a34a', '#0284c7'
  ];

  const DAY_OF_WEEK_LABELS = {
    1: 'Thứ 2',
    2: 'Thứ 3',
    3: 'Thứ 4',
    4: 'Thứ 5',
    5: 'Thứ 6',
    6: 'Thứ 7',
    0: 'Chủ nhật'
  };

  const STATUS_LABELS = {
    scheduled: 'Đã lên lịch',
    completed: 'Đã học',
    makeup: 'Học bù',
    absent_excused: 'Nghỉ có phép',
    absent_unexcused: 'Nghỉ không phép'
  };

  function uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function toDateStr(year, month, day) {
    return `${year}-${pad2(month + 1)}-${pad2(day)}`;
  }

  function formatVND(num) {
    return new Intl.NumberFormat('vi-VN').format(Number(num) || 0) + ' đ';
  }

  function slugifyVi(str) {
    return (str || 'hoc_sinh')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_|_$/g, '');
  }

  function buildSeedData() {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const todayDay = now.getDate();

    const students = [
      {
        id: 'stu_minh_anh',
        name: 'Nguyễn Minh Anh',
        grade: 'Lớp 9',
        subject: 'Toán ôn thi vào 10',
        parentName: 'Chị Lan (Mẹ Minh Anh)',
        parentPhone: '0912 345 678',
        feePerSession: 250000,
        color: '#0f766e',
        recurring: [
          { dayOfWeek: 1, startTime: '18:00', endTime: '19:30' },
          { dayOfWeek: 4, startTime: '18:00', endTime: '19:30' }
        ]
      },
      {
        id: 'stu_gia_bao',
        name: 'Trần Gia Bảo',
        grade: 'Lớp 7',
        subject: 'Tiếng Anh giao tiếp & Ngữ pháp',
        parentName: 'Anh Hùng (Bố Gia Bảo)',
        parentPhone: '0987 654 321',
        feePerSession: 200000,
        color: '#2563eb',
        recurring: [
          { dayOfWeek: 2, startTime: '17:30', endTime: '19:00' },
          { dayOfWeek: 5, startTime: '17:30', endTime: '19:00' }
        ]
      },
      {
        id: 'stu_thao_vy',
        name: 'Lê Thảo Vy',
        grade: 'Lớp 12',
        subject: 'Vật Lý luyện thi ĐH',
        parentName: 'Chị Hương (Mẹ Thảo Vy)',
        parentPhone: '0909 112 233',
        feePerSession: 300000,
        color: '#7c3aed',
        recurring: [
          { dayOfWeek: 3, startTime: '19:00', endTime: '20:30' },
          { dayOfWeek: 6, startTime: '09:00', endTime: '10:30' }
        ]
      },
      {
        id: 'stu_duc_huy',
        name: 'Phạm Đức Huy',
        grade: 'Lớp 5',
        subject: 'Toán tư duy',
        parentName: 'Chị Mai (Mẹ Đức Huy)',
        parentPhone: '0933 889 900',
        feePerSession: 180000,
        color: '#ea580c',
        recurring: [
          { dayOfWeek: 0, startTime: '15:00', endTime: '16:30' },
          { dayOfWeek: 3, startTime: '17:00', endTime: '18:30' }
        ]
      }
    ];

    const sampleTopics = {
      stu_minh_anh: ['Hệ phương trình bậc nhất', 'Hình học đường tròn', 'Giải bài toán bằng lập PT', 'Đề thi thử số 1'],
      stu_gia_bao: ['Thì hiện tại hoàn thành', 'Luyện nghe Unit 5', 'Câu điều kiện loại 1', 'Kiểm tra từ vựng'],
      stu_thao_vy: ['Dao động điều hòa', 'Sóng cơ & Giao thoa', 'Dòng điện xoay chiều', 'Tổng ôn mạch RLC'],
      stu_duc_huy: ['Phân số & Tỉ số phần trăm', 'Hình tam giác & Hình thang', 'Toán chuyển động đều', 'Luyện đề tư duy']
    };

    const sessions = [];
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    for (const st of students) {
      let topicIdx = 0;
      for (let d = 1; d <= daysInMonth; d++) {
        const dt = new Date(year, month, d);
        const dow = dt.getDay();
        const slots = st.recurring.filter(r => r.dayOfWeek === dow);
        for (const slot of slots) {
          let status = 'scheduled';
          let note = '';
          let topic = sampleTopics[st.id][topicIdx % sampleTopics[st.id].length];

          if (d < todayDay) {
            if (st.id === 'stu_gia_bao' && topicIdx === 2) {
              status = 'absent_excused';
              note = 'Gia đình xin nghỉ phép do bé bị cảm.';
            } else {
              status = 'completed';
              note = 'Con tập trung tốt, hoàn thành đầy đủ bài tập trên lớp.';
            }
          } else if (d === todayDay) {
            status = 'scheduled';
            note = 'Chuẩn bị vở bài tập và đề cương ôn tập.';
          }

          sessions.push({
            id: uid('ses'),
            studentId: st.id,
            date: toDateStr(year, month, d),
            startTime: slot.startTime,
            endTime: slot.endTime,
            status,
            topic,
            note
          });
          topicIdx++;
        }
      }
    }

    // Add 1 makeup session for Gia Bảo
    const makeupDay = Math.min(daysInMonth, Math.max(1, todayDay + 1));
    sessions.push({
      id: uid('ses'),
      studentId: 'stu_gia_bao',
      date: toDateStr(year, month, makeupDay),
      startTime: '15:30',
      endTime: '17:00',
      status: 'makeup',
      topic: 'Học bù ngữ pháp Unit 5',
      note: 'Buổi học bù cho ngày bé nghỉ ốm.'
    });

    return {
      tutorName: 'Gia sư Minh Quân',
      tutorPhone: '0901 234 567',
      students,
      sessions,
      parentNotes: {
        stu_minh_anh: 'Minh Anh tháng này tiếp thu rất nhanh phần hình học đường tròn. Phụ huynh nhắc con làm thêm 2 đề ôn tập cuối tuần nhé!',
        stu_gia_bao: 'Gia Bảo phát âm tiến bộ rõ rệt, tự tin hơn khi phản xạ tiếng Anh. Đã xếp 1 buổi học bù trong tháng.',
        stu_thao_vy: 'Thảo Vy nắm chắc lý thuyết sóng cơ, cần luyện thêm tốc độ bấm máy giải nhanh câu trắc nghiệm.',
        stu_duc_huy: 'Đức Huy rất chăm chỉ và hứng thú với toán tư duy. Con cần đọc kỹ đề hơn để tránh nhầm đơn vị.'
      }
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.students) && Array.isArray(parsed.sessions)) {
          if (!parsed.parentNotes) parsed.parentNotes = {};
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Could not load saved state:', e);
    }
    const seed = buildSeedData();
    saveState(seed);
    return seed;
  }

  function saveState(st) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
    } catch (e) {
      console.warn('Could not save state:', e);
    }
  }

  // App runtime state
  let state = loadState();
  const today = new Date();
  let viewYear = today.getFullYear();
  let viewMonth = today.getMonth();
  let activeView = 'calendar';
  let filterStudentId = 'all';
  let exportTheme = 'emerald';

  // DOM helpers
  const $ = id => document.getElementById(id);

  function showToast(msg) {
    const container = $('toastContainer');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 2800);
  }

  function getStudentById(id) {
    return state.students.find(s => s.id === id);
  }

  function getMonthSessions(year = viewYear, month = viewMonth, studentId = 'all') {
    const prefix = `${year}-${pad2(month + 1)}-`;
    return state.sessions
      .filter(s => s.date.startsWith(prefix))
      .filter(s => studentId === 'all' || s.studentId === studentId)
      .sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime));
  }

  function detectConflicts(sessions) {
    // Returns Set of session IDs that overlap in time on the same date (ignoring absent sessions)
    const active = sessions.filter(s => s.status !== 'absent_excused' && s.status !== 'absent_unexcused');
    const byDate = {};
    for (const s of active) {
      if (!byDate[s.date]) byDate[s.date] = [];
      byDate[s.date].push(s);
    }
    const conflictIds = new Set();
    const conflictDetails = [];

    for (const [date, list] of Object.entries(byDate)) {
      list.sort((a, b) => a.startTime.localeCompare(b.startTime));
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          if (list[i].endTime > list[j].startTime) {
            conflictIds.add(list[i].id);
            conflictIds.add(list[j].id);
            const s1 = getStudentById(list[i].studentId)?.name || 'HS 1';
            const s2 = getStudentById(list[j].studentId)?.name || 'HS 2';
            const [, mm, dd] = date.split('-');
            conflictDetails.push(`${dd}/${mm}: ${s1} (${list[i].startTime}-${list[i].endTime}) trùng với ${s2} (${list[j].startTime}-${list[j].endTime})`);
          }
        }
      }
    }
    return { conflictIds, conflictDetails };
  }

  // Renderers
  function renderAll() {
    $('currentMonthLabel').textContent = `Tháng ${viewMonth + 1}, ${viewYear}`;
    $('tutorNameInput').value = state.tutorName || '';
    $('tutorPhoneInput').value = state.tutorPhone || '';

    renderSidebarStudents();
    renderKPIs();
    renderCalendar();
    renderStudentsView();
    renderSessionsTable();
    populateSelects();
    if (activeView === 'export') {
      renderExportPreview();
    }
  }

  function renderSidebarStudents() {
    const list = $('sidebarStudentList');
    const monthSessions = getMonthSessions(viewYear, viewMonth, 'all');

    const allBtn = document.createElement('button');
    allBtn.className = `student-filter-item ${filterStudentId === 'all' ? 'active' : ''}`;
    allBtn.innerHTML = `
      <div class="student-filter-left">
        <span class="color-dot" style="background:#0f172a"></span>
        <div>
          <div class="student-filter-name">Tất cả học sinh</div>
          <div class="student-filter-sub">${state.students.length} học sinh</div>
        </div>
      </div>
      <span class="student-count-pill">${monthSessions.length}</span>
    `;
    allBtn.onclick = () => {
      filterStudentId = 'all';
      renderAll();
    };

    list.innerHTML = '';
    list.appendChild(allBtn);

    state.students.forEach(st => {
      const count = monthSessions.filter(s => s.studentId === st.id).length;
      const row = document.createElement('div');
      row.className = `student-filter-item ${filterStudentId === st.id ? 'active' : ''}`;
      row.innerHTML = `
        <div class="student-filter-left">
          <span class="color-dot" style="background:${st.color}"></span>
          <div style="min-width:0">
            <div class="student-filter-name">${escapeHtml(st.name)}</div>
            <div class="student-filter-sub">${escapeHtml(st.subject)}</div>
          </div>
        </div>
        <div class="student-filter-right">
          <span class="student-count-pill">${count}</span>
          <button type="button" class="sidebar-stu-del" title="Xóa học sinh ${escapeHtml(st.name)}">&times;</button>
        </div>
      `;
      row.onclick = () => {
        filterStudentId = st.id;
        renderAll();
      };
      row.querySelector('.sidebar-stu-del').onclick = (e) => {
        e.stopPropagation();
        deleteStudentById(st.id);
      };
      list.appendChild(row);
    });
  }

  function deleteStudentById(studentId) {
    const st = getStudentById(studentId);
    if (!st) return;
    if (confirm(`Xóa học sinh "${st.name}" và toàn bộ buổi học của em ấy?`)) {
      state.students = state.students.filter(x => x.id !== studentId);
      state.sessions = state.sessions.filter(x => x.studentId !== studentId);
      if (state.parentNotes) delete state.parentNotes[studentId];
      if (filterStudentId === studentId) filterStudentId = 'all';
      saveState(state);
      $('studentModal').classList.add('hidden');
      renderAll();
      showToast(`Đã xóa học sinh ${st.name}`);
    }
  }

  function renderKPIs() {
    const allMonth = getMonthSessions(viewYear, viewMonth, 'all');
    const filtered = getMonthSessions(viewYear, viewMonth, filterStudentId);
    const { conflictDetails } = detectConflicts(allMonth);

    const total = filtered.length;
    const completed = filtered.filter(s => s.status === 'completed').length;
    const makeup = filtered.filter(s => s.status === 'makeup').length;
    const absent = filtered.filter(s => s.status === 'absent_excused' || s.status === 'absent_unexcused').length;

    const activeStudentIds = new Set(filtered.map(s => s.studentId));
    let expectedTuition = 0;
    let completedTuition = 0;
    filtered.forEach(s => {
      const st = getStudentById(s.studentId);
      const fee = Number(st?.feePerSession) || 0;
      if (s.status !== 'absent_excused' && s.status !== 'absent_unexcused') {
        expectedTuition += fee;
      }
      if (s.status === 'completed' || s.status === 'makeup') {
        completedTuition += fee;
      }
    });

    $('kpiTotal').textContent = total;
    $('kpiStudentsActive').textContent = `${activeStudentIds.size} học sinh có lịch`;
    $('kpiCompleted').textContent = completed;
    $('kpiRate').textContent = total ? `${Math.round((completed / total) * 100)}% hoàn thành` : '0% hoàn thành';
    $('kpiAbsentMakeup').textContent = `${absent} / ${makeup}`;
    $('kpiConflictText').textContent = conflictDetails.length
      ? `${conflictDetails.length} khung giờ bị trùng!`
      : 'Không có trùng lịch';
    $('kpiTuition').textContent = formatVND(expectedTuition);
    $('kpiTuitionCompleted').textContent = `Đã dạy: ${formatVND(completedTuition)}`;

    const banner = $('conflictBanner');
    if (conflictDetails.length > 0) {
      banner.classList.remove('hidden');
      $('conflictBannerText').textContent = `Cảnh báo trùng lịch (${conflictDetails.length}): ${conflictDetails.slice(0, 2).join(' | ')}`;
    } else {
      banner.classList.add('hidden');
    }
  }

  function renderCalendar() {
    const grid = $('calendarGrid');
    grid.innerHTML = '';

    const activeStudent = filterStudentId === 'all' ? null : getStudentById(filterStudentId);
    $('activeFilterBadge').textContent = activeStudent ? `${activeStudent.name} (${activeStudent.subject})` : 'Tất cả học sinh';
    $('clearFilterBtn').classList.toggle('hidden', filterStudentId === 'all');

    const allMonthSessions = getMonthSessions(viewYear, viewMonth, 'all');
    const { conflictIds } = detectConflicts(allMonthSessions);
    const sessions = getMonthSessions(viewYear, viewMonth, filterStudentId);

    const byDate = {};
    sessions.forEach(s => {
      if (!byDate[s.date]) byDate[s.date] = [];
      byDate[s.date].push(s);
    });

    const firstDay = new Date(viewYear, viewMonth, 1);
    const lastDay = new Date(viewYear, viewMonth + 1, 0);
    const startOffset = (firstDay.getDay() + 6) % 7;
    const totalCells = Math.ceil((startOffset + lastDay.getDate()) / 7) * 7;
    const todayStr = toDateStr(today.getFullYear(), today.getMonth(), today.getDate());

    for (let i = 0; i < totalCells; i++) {
      const cellDate = new Date(viewYear, viewMonth, i - startOffset + 1);
      const dateStr = toDateStr(cellDate.getFullYear(), cellDate.getMonth(), cellDate.getDate());
      const inMonth = cellDate.getMonth() === viewMonth;

      const cell = document.createElement('div');
      cell.className = `cal-cell ${inMonth ? '' : 'other-month'} ${dateStr === todayStr ? 'is-today' : ''}`;

      const header = document.createElement('div');
      header.className = 'cal-cell-header';
      header.innerHTML = `
        <span class="cal-day-num">${cellDate.getDate()}</span>
        <button class="cal-add-btn" title="Thêm buổi học ngày ${cellDate.getDate()}/${cellDate.getMonth() + 1}">+</button>
      `;
      header.querySelector('.cal-add-btn').onclick = (e) => {
        e.stopPropagation();
        openSessionModal(null, dateStr);
      };
      cell.appendChild(header);

      const evList = document.createElement('div');
      evList.className = 'cal-events';
      const dayEvents = inMonth ? (byDate[dateStr] || []) : [];

      dayEvents.forEach(ev => {
        const st = getStudentById(ev.studentId);
        const pill = document.createElement('div');
        pill.className = `cal-event-pill ${conflictIds.has(ev.id) ? 'has-conflict' : ''}`;
        pill.style.borderLeftColor = st?.color || '#0f766e';
        pill.innerHTML = `
          <div class="cal-event-top">
            <span class="cal-event-name">${escapeHtml(st?.name || 'Học sinh')}</span>
            <span class="status-mini-badge status-${ev.status}">${shortStatus(ev.status)}</span>
          </div>
          <div class="cal-event-time">
            <span>${ev.startTime}–${ev.endTime}</span>
            ${conflictIds.has(ev.id) ? '<span style="color:#d97706;font-weight:700">⚠ Trùng</span>' : ''}
          </div>
        `;
        pill.onclick = (e) => {
          e.stopPropagation();
          openSessionModal(ev);
        };
        evList.appendChild(pill);
      });

      cell.appendChild(evList);
      grid.appendChild(cell);
    }
  }

  function shortStatus(status) {
    switch (status) {
      case 'completed': return '✓';
      case 'makeup': return 'Bù';
      case 'absent_excused': return 'Nghỉ';
      case 'absent_unexcused': return 'KP';
      default: return 'Lịch';
    }
  }

  function renderStudentsView() {
    const grid = $('studentsGrid');
    grid.innerHTML = '';

    if (state.students.length === 0) {
      grid.innerHTML = `<div class="empty-state">Chưa có học sinh nào. Hãy bấm "+ Thêm học sinh" để bắt đầu.</div>`;
      return;
    }

    const monthSessions = getMonthSessions(viewYear, viewMonth, 'all');

    state.students.forEach(st => {
      const stuSessions = monthSessions.filter(s => s.studentId === st.id);
      const completed = stuSessions.filter(s => s.status === 'completed').length;
      const card = document.createElement('div');
      card.className = 'student-card';
      card.style.borderTopColor = st.color;

      const recurringHtml = (st.recurring || []).length
        ? st.recurring.map(r => `<span class="recurring-tag">${DAY_OF_WEEK_LABELS[r.dayOfWeek]} • ${r.startTime}-${r.endTime}</span>`).join('')
        : `<span class="recurring-tag">Chưa cài lịch cố định</span>`;

      card.innerHTML = `
        <div class="student-card-top">
          <div>
            <div class="student-card-name">${escapeHtml(st.name)}</div>
            <div class="student-card-meta">${escapeHtml([st.grade, st.subject].filter(Boolean).join(' • '))}</div>
          </div>
          <span class="student-count-pill">${completed}/${stuSessions.length} buổi</span>
        </div>

        <div class="student-info-rows">
          <div class="student-info-row"><span>Phụ huynh</span><span>${escapeHtml(st.parentName || '—')}</span></div>
          <div class="student-info-row"><span>SĐT / Zalo</span><span>${escapeHtml(st.parentPhone || '—')}</span></div>
          <div class="student-info-row"><span>Học phí / buổi</span><span>${formatVND(st.feePerSession)}</span></div>
        </div>

        <div class="recurring-tags">${recurringHtml}</div>

        <div class="student-card-actions">
          <button class="btn-primary btn-export-stu">Xuất ảnh PH</button>
          <button class="btn-secondary btn-edit-stu">Sửa</button>
          <button class="btn-danger btn-del-stu" style="flex:0 0 auto;padding:8px 11px">Xóa</button>
        </div>
      `;

      card.querySelector('.btn-export-stu').onclick = () => {
        switchView('export');
        $('exportStudentSelect').value = st.id;
        $('exportParentNote').value = state.parentNotes[st.id] || '';
        renderExportPreview();
      };
      card.querySelector('.btn-edit-stu').onclick = () => openStudentModal(st);
      card.querySelector('.btn-del-stu').onclick = () => deleteStudentById(st.id);

      grid.appendChild(card);
    });
  }

  function renderSessionsTable() {
    const tbody = $('sessionsTableBody');
    const stuFilter = $('sessionFilterStudent').value || 'all';
    const statusFilter = $('sessionFilterStatus').value || 'all';

    let list = getMonthSessions(viewYear, viewMonth, stuFilter);
    if (statusFilter !== 'all') {
      list = list.filter(s => s.status === statusFilter);
    }

    tbody.innerHTML = '';
    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" class="empty-state">Không có buổi học nào khớp bộ lọc trong tháng ${viewMonth + 1}/${viewYear}.</td></tr>`;
      return;
    }

    list.forEach(s => {
      const st = getStudentById(s.studentId);
      const [yy, mm, dd] = s.date.split('-');
      const dow = DAY_OF_WEEK_LABELS[new Date(Number(yy), Number(mm) - 1, Number(dd)).getDay()];

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>
          <strong>${dd}/${mm}/${yy}</strong> (${dow})<br/>
          <span style="color:#64748b;font-size:12px">${s.startTime} – ${s.endTime}</span>
        </td>
        <td>
          <div style="display:flex;align-items:center;gap:8px">
            <span class="color-dot" style="background:${st?.color || '#0f766e'}"></span>
            <strong>${escapeHtml(st?.name || 'Đã xóa')}</strong>
          </div>
        </td>
        <td>${escapeHtml(st?.subject || '—')}</td>
        <td>
          <select class="status-select-inline">
            ${Object.entries(STATUS_LABELS).map(([k, v]) => `<option value="${k}" ${s.status === k ? 'selected' : ''}>${v}</option>`).join('')}
          </select>
        </td>
        <td>
          <div><strong>${escapeHtml(s.topic || '')}</strong></div>
          <div style="font-size:12px;color:#64748b">${escapeHtml(s.note || '—')}</div>
        </td>
        <td class="text-right">
          <button class="btn-subtle btn-edit-ses">Sửa</button>
        </td>
      `;

      tr.querySelector('.status-select-inline').onchange = (e) => {
        s.status = e.target.value;
        saveState(state);
        renderKPIs();
        renderCalendar();
        renderStudentsView();
        showToast('Đã cập nhật trạng thái buổi học');
      };
      tr.querySelector('.btn-edit-ses').onclick = () => openSessionModal(s);
      tbody.appendChild(tr);
    });
  }

  function populateSelects() {
    // Session modal student select
    const sesStuSel = $('sessionStudentInput');
    const prevSesStu = sesStuSel.value;
    sesStuSel.innerHTML = state.students.map(s => `<option value="${s.id}">${escapeHtml(s.name)} — ${escapeHtml(s.subject)}</option>`).join('');
    if (prevSesStu && getStudentById(prevSesStu)) sesStuSel.value = prevSesStu;

    // Sessions filter student select
    const filStuSel = $('sessionFilterStudent');
    const prevFil = filStuSel.value || 'all';
    filStuSel.innerHTML = `<option value="all">Tất cả học sinh</option>` +
      state.students.map(s => `<option value="${s.id}">${escapeHtml(s.name)}</option>`).join('');
    filStuSel.value = prevFil;

    // Export student select
    const expStuSel = $('exportStudentSelect');
    const prevExp = expStuSel.value;
    expStuSel.innerHTML = state.students.map(s => `<option value="${s.id}">${escapeHtml(s.name)} (${escapeHtml(s.parentName || 'Phụ huynh')})</option>`).join('');
    if (prevExp && getStudentById(prevExp)) {
      expStuSel.value = prevExp;
    } else if (filterStudentId !== 'all' && getStudentById(filterStudentId)) {
      expStuSel.value = filterStudentId;
    } else if (state.students[0]) {
      expStuSel.value = state.students[0].id;
    }

    const currentExpStu = expStuSel.value;
    if (currentExpStu && document.activeElement !== $('exportParentNote')) {
      $('exportParentNote').value = state.parentNotes[currentExpStu] || '';
    }
  }

  // Export Preview & Download
  function renderExportPreview() {
    const studentId = $('exportStudentSelect').value;
    const student = getStudentById(studentId);
    const canvas = $('exportPreviewCanvas');
    if (!student) {
      const ctx = canvas.getContext('2d');
      canvas.width = 800;
      canvas.height = 300;
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, 800, 300);
      ctx.fillStyle = '#64748b';
      ctx.font = '18px sans-serif';
      ctx.fillText('Vui lòng thêm ít nhất 1 học sinh để xuất ảnh lịch học.', 140, 150);
      return;
    }

    const sessions = getMonthSessions(viewYear, viewMonth, student.id);
    const dims = window.ParentCardExporter.renderParentScheduleCard(canvas, {
      student,
      sessions,
      year: viewYear,
      month: viewMonth,
      tutorName: state.tutorName,
      tutorPhone: state.tutorPhone,
      parentNote: $('exportParentNote').value,
      themeKey: exportTheme,
      showTuition: $('exportShowTuition').checked,
      showNotes: $('exportShowNotes').checked,
      showLegend: $('exportShowLegend').checked
    });

    $('previewResolutionBadge').textContent = `HD ${dims.width} × ${dims.height}px`;
  }

  function downloadCanvasForStudent(student) {
    const offscreen = document.createElement('canvas');
    const sessions = getMonthSessions(viewYear, viewMonth, student.id);
    window.ParentCardExporter.renderParentScheduleCard(offscreen, {
      student,
      sessions,
      year: viewYear,
      month: viewMonth,
      tutorName: state.tutorName,
      tutorPhone: state.tutorPhone,
      parentNote: state.parentNotes[student.id] || '',
      themeKey: exportTheme,
      showTuition: $('exportShowTuition').checked,
      showNotes: $('exportShowNotes').checked,
      showLegend: $('exportShowLegend').checked
    });

    const link = document.createElement('a');
    link.download = `Lich_Hoc_T${pad2(viewMonth + 1)}_${viewYear}_${slugifyVi(student.name)}.png`;
    link.href = offscreen.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  async function batchExportAllParents() {
    if (state.students.length === 0) {
      showToast('Chưa có học sinh nào để xuất ảnh.');
      return;
    }
    showToast(`Đang xuất ${state.students.length} ảnh lịch học cho từng phụ huynh...`);
    for (let i = 0; i < state.students.length; i++) {
      downloadCanvasForStudent(state.students[i]);
      await new Promise(r => setTimeout(r, 320));
    }
    showToast(`Hoàn tất! Đã tải xuống ${state.students.length} ảnh PNG cho phụ huynh.`);
  }

  // Auto-schedule month based on recurring slots
  function autoScheduleCurrentMonth() {
    const targets = filterStudentId === 'all'
      ? state.students
      : state.students.filter(s => s.id === filterStudentId);

    if (targets.length === 0) {
      showToast('Chưa có học sinh nào để phân bổ.');
      return;
    }

    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    let added = 0;

    targets.forEach(st => {
      if (!st.recurring || st.recurring.length === 0) return;
      for (let d = 1; d <= daysInMonth; d++) {
        const dt = new Date(viewYear, viewMonth, d);
        const dow = dt.getDay();
        const dateStr = toDateStr(viewYear, viewMonth, d);

        st.recurring
          .filter(slot => Number(slot.dayOfWeek) === dow)
          .forEach(slot => {
            const exists = state.sessions.some(
              s => s.studentId === st.id && s.date === dateStr && s.startTime === slot.startTime
            );
            if (!exists) {
              state.sessions.push({
                id: uid('ses'),
                studentId: st.id,
                date: dateStr,
                startTime: slot.startTime,
                endTime: slot.endTime,
                status: 'scheduled',
                topic: '',
                note: ''
              });
              added++;
            }
          });
      }
    });

    if (added > 0) {
      saveState(state);
      renderAll();
      showToast(`Đã tự động phân bổ thêm ${added} buổi học trong tháng ${viewMonth + 1}/${viewYear}!`);
    } else {
      showToast(`Tháng ${viewMonth + 1}/${viewYear} đã có đủ các buổi theo lịch cố định.`);
    }
  }

  // Modals: Student
  function openStudentModal(student = null) {
    $('studentModalTitle').textContent = student ? 'Chỉnh sửa học sinh' : 'Thêm học sinh mới';
    $('studentIdInput').value = student?.id || '';
    $('studentNameInput').value = student?.name || '';
    $('studentGradeInput').value = student?.grade || '';
    $('studentSubjectInput').value = student?.subject || '';
    $('studentFeeInput').value = student?.feePerSession ?? 200000;
    $('parentNameInput').value = student?.parentName || '';
    $('parentPhoneInput').value = student?.parentPhone || '';
    const color = student?.color || STUDENT_COLORS[state.students.length % STUDENT_COLORS.length];
    $('studentColorInput').value = color;

    renderColorSwatches(color);
    const container = $('recurringSlotsContainer');
    container.innerHTML = '';
    const slots = student?.recurring?.length ? student.recurring : [{ dayOfWeek: 1, startTime: '18:00', endTime: '19:30' }];
    slots.forEach(sl => addRecurringSlotRow(sl));

    $('deleteStudentModalBtn').classList.toggle('hidden', !student);
    $('studentModal').classList.remove('hidden');
  }

  function renderColorSwatches(selected) {
    const wrap = $('studentColorSwatches');
    wrap.innerHTML = '';
    STUDENT_COLORS.forEach(c => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `color-swatch ${c === selected ? 'active' : ''}`;
      btn.style.background = c;
      btn.onclick = () => {
        $('studentColorInput').value = c;
        renderColorSwatches(c);
      };
      wrap.appendChild(btn);
    });
  }

  function addRecurringSlotRow(slot = { dayOfWeek: 1, startTime: '18:00', endTime: '19:30' }) {
    const row = document.createElement('div');
    row.className = 'recurring-slot-row';
    row.innerHTML = `
      <select class="form-select slot-dow">
        <option value="1" ${slot.dayOfWeek == 1 ? 'selected' : ''}>Thứ 2</option>
        <option value="2" ${slot.dayOfWeek == 2 ? 'selected' : ''}>Thứ 3</option>
        <option value="3" ${slot.dayOfWeek == 3 ? 'selected' : ''}>Thứ 4</option>
        <option value="4" ${slot.dayOfWeek == 4 ? 'selected' : ''}>Thứ 5</option>
        <option value="5" ${slot.dayOfWeek == 5 ? 'selected' : ''}>Thứ 6</option>
        <option value="6" ${slot.dayOfWeek == 6 ? 'selected' : ''}>Thứ 7</option>
        <option value="0" ${slot.dayOfWeek == 0 ? 'selected' : ''}>Chủ nhật</option>
      </select>
      <input type="time" class="form-input slot-start" value="${slot.startTime || '18:00'}" />
      <input type="time" class="form-input slot-end" value="${slot.endTime || '19:30'}" />
      <button type="button" class="icon-btn" title="Xóa khung giờ">&times;</button>
    `;
    row.querySelector('.icon-btn').onclick = () => row.remove();
    $('recurringSlotsContainer').appendChild(row);
  }

  // Modals: Session
  function openSessionModal(session = null, defaultDateStr = null) {
    if (state.students.length === 0) {
      showToast('Hãy thêm học sinh trước khi tạo buổi học.');
      openStudentModal();
      return;
    }
    populateSelects();
    $('sessionModalTitle').textContent = session ? 'Cập nhật buổi học' : 'Thêm buổi học mới';
    $('sessionIdInput').value = session?.id || '';
    $('sessionStudentInput').value = session?.studentId || (filterStudentId !== 'all' ? filterStudentId : state.students[0].id);
    $('sessionDateInput').value = session?.date || defaultDateStr || toDateStr(viewYear, viewMonth, today.getDate());
    $('sessionStartInput').value = session?.startTime || '18:00';
    $('sessionEndInput').value = session?.endTime || '19:30';
    $('sessionStatusInput').value = session?.status || 'scheduled';
    $('sessionTopicInput').value = session?.topic || '';
    $('sessionNoteInput').value = session?.note || '';

    $('deleteSessionBtn').classList.toggle('hidden', !session);
    $('sessionModal').classList.remove('hidden');
  }

  function switchView(viewName) {
    activeView = viewName;
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === viewName);
    });
    document.querySelectorAll('.view-panel').forEach(p => {
      p.classList.toggle('active', p.id === `view-${viewName}`);
    });
    $('sidebar').classList.remove('open');
    if (viewName === 'export') {
      populateSelects();
      renderExportPreview();
    }
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Event Wiring
  function bindEvents() {
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.onclick = () => switchView(btn.dataset.view);
    });

    $('mobileMenuBtn').onclick = () => $('sidebar').classList.toggle('open');

    $('prevMonthBtn').onclick = () => {
      viewMonth--;
      if (viewMonth < 0) { viewMonth = 11; viewYear--; }
      renderAll();
    };
    $('nextMonthBtn').onclick = () => {
      viewMonth++;
      if (viewMonth > 11) { viewMonth = 0; viewYear++; }
      renderAll();
    };
    $('todayBtn').onclick = () => {
      viewYear = today.getFullYear();
      viewMonth = today.getMonth();
      renderAll();
    };

    $('clearFilterBtn').onclick = () => {
      filterStudentId = 'all';
      renderAll();
    };

    $('autoScheduleBtn').onclick = autoScheduleCurrentMonth;
    $('addSessionBtn').onclick = () => openSessionModal();
    $('addStudentBtn').onclick = () => openStudentModal();
    $('quickAddStudentBtn').onclick = () => openStudentModal();
    $('addRecurringSlotBtn').onclick = () => addRecurringSlotRow();

    // Tutor profile live save
    $('tutorNameInput').oninput = (e) => {
      state.tutorName = e.target.value;
      saveState(state);
      if (activeView === 'export') renderExportPreview();
    };
    $('tutorPhoneInput').oninput = (e) => {
      state.tutorPhone = e.target.value;
      saveState(state);
      if (activeView === 'export') renderExportPreview();
    };

    // Close modals
    document.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.onclick = () => $(btn.dataset.closeModal).classList.add('hidden');
    });
    document.querySelectorAll('.modal-backdrop').forEach(bg => {
      bg.onclick = (e) => {
        if (e.target === bg) bg.classList.add('hidden');
      };
    });

    // Save Student
    $('studentForm').onsubmit = (e) => {
      e.preventDefault();
      const id = $('studentIdInput').value;
      const recurring = Array.from(document.querySelectorAll('#recurringSlotsContainer .recurring-slot-row')).map(row => ({
        dayOfWeek: Number(row.querySelector('.slot-dow').value),
        startTime: row.querySelector('.slot-start').value,
        endTime: row.querySelector('.slot-end').value
      }));

      const payload = {
        id: id || uid('stu'),
        name: $('studentNameInput').value.trim(),
        grade: $('studentGradeInput').value.trim(),
        subject: $('studentSubjectInput').value.trim(),
        feePerSession: Number($('studentFeeInput').value) || 0,
        parentName: $('parentNameInput').value.trim(),
        parentPhone: $('parentPhoneInput').value.trim(),
        color: $('studentColorInput').value,
        recurring
      };

      if (id) {
        const idx = state.students.findIndex(s => s.id === id);
        if (idx >= 0) state.students[idx] = payload;
        showToast(`Đã cập nhật thông tin ${payload.name}`);
      } else {
        state.students.push(payload);
        showToast(`Đã thêm học sinh ${payload.name}`);
      }

      saveState(state);
      $('studentModal').classList.add('hidden');
      renderAll();
    };

    $('deleteStudentModalBtn').onclick = () => {
      const id = $('studentIdInput').value;
      if (id) deleteStudentById(id);
    };

    $('clearAllDataBtn').onclick = () => {
      if (confirm('Xóa toàn bộ học sinh và buổi học hiện tại để bắt đầu nhập mới từ đầu?')) {
        state.students = [];
        state.sessions = [];
        state.parentNotes = {};
        filterStudentId = 'all';
        saveState(state);
        renderAll();
        showToast('Đã xóa toàn bộ dữ liệu, bạn có thể thêm học sinh mới!');
      }
    };

    // Save Session
    $('sessionForm').onsubmit = (e) => {
      e.preventDefault();
      const id = $('sessionIdInput').value;
      const payload = {
        id: id || uid('ses'),
        studentId: $('sessionStudentInput').value,
        date: $('sessionDateInput').value,
        startTime: $('sessionStartInput').value,
        endTime: $('sessionEndInput').value,
        status: $('sessionStatusInput').value,
        topic: $('sessionTopicInput').value.trim(),
        note: $('sessionNoteInput').value.trim()
      };

      if (id) {
        const idx = state.sessions.findIndex(s => s.id === id);
        if (idx >= 0) state.sessions[idx] = payload;
        showToast('Đã cập nhật buổi học');
      } else {
        state.sessions.push(payload);
        showToast('Đã thêm buổi học mới');
      }

      saveState(state);
      $('sessionModal').classList.add('hidden');
      renderAll();
    };

    $('deleteSessionBtn').onclick = () => {
      const id = $('sessionIdInput').value;
      if (!id) return;
      state.sessions = state.sessions.filter(s => s.id !== id);
      saveState(state);
      $('sessionModal').classList.add('hidden');
      renderAll();
      showToast('Đã xóa buổi học');
    };

    // Sessions filters
    $('sessionFilterStudent').onchange = renderSessionsTable;
    $('sessionFilterStatus').onchange = renderSessionsTable;

    // Export controls
    $('exportStudentSelect').onchange = () => {
      const id = $('exportStudentSelect').value;
      $('exportParentNote').value = state.parentNotes[id] || '';
      renderExportPreview();
    };
    $('exportParentNote').oninput = (e) => {
      const id = $('exportStudentSelect').value;
      if (id) {
        state.parentNotes[id] = e.target.value;
        saveState(state);
      }
      renderExportPreview();
    };
    ['exportShowTuition', 'exportShowNotes', 'exportShowLegend'].forEach(id => {
      $(id).onchange = renderExportPreview;
    });
    document.querySelectorAll('#exportThemePicker .theme-chip').forEach(btn => {
      btn.onclick = () => {
        exportTheme = btn.dataset.theme;
        document.querySelectorAll('#exportThemePicker .theme-chip').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderExportPreview();
      };
    });

    $('downloadSinglePngBtn').onclick = () => {
      const st = getStudentById($('exportStudentSelect').value);
      if (!st) return;
      downloadCanvasForStudent(st);
      showToast(`Đã tải ảnh lịch học cho phụ huynh của ${st.name}`);
    };

    $('copyPngBtn').onclick = async () => {
      const canvas = $('exportPreviewCanvas');
      try {
        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        showToast('Đã sao chép ảnh! Bạn có thể Ctrl+V dán ngay vào Zalo.');
      } catch (err) {
        showToast('Trình duyệt không hỗ trợ sao chép trực tiếp, hãy dùng nút Tải ảnh PNG.');
      }
    };

    $('batchExportAllBtn').onclick = batchExportAllParents;

    // Backup & Restore JSON
    $('backupDataBtn').onclick = () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sao_luu_lich_gia_su_${toDateStr(today.getFullYear(), today.getMonth(), today.getDate())}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Đã tải xuống file sao lưu dữ liệu');
    };

    $('restoreDataBtn').onclick = () => $('restoreFileInput').click();
    $('restoreFileInput').onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (Array.isArray(parsed.students) && Array.isArray(parsed.sessions)) {
            state = parsed;
            if (!state.parentNotes) state.parentNotes = {};
            saveState(state);
            renderAll();
            showToast('Khôi phục dữ liệu thành công!');
          } else {
            showToast('File không đúng định dạng sao lưu.');
          }
        } catch {
          showToast('Không thể đọc file JSON này.');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    };
  }

  // Init
  bindEvents();
  renderAll();
  // Re-render preview once web font finishes loading
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (activeView === 'export') renderExportPreview();
    });
  }
})();
