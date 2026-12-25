/* =========================================================
   PRÓXIMOS CURSOS — edita esta lista para publicar fechas.
   estado: "abierto" | "proximamente" | "lleno"
   lugares: lugares disponibles (deja null si no quieres mostrarlo)
   costo: texto libre, por ejemplo "$4,500 MXN" (deja "" para ocultarlo)
   ========================================================= */
const PROXIMOS_CURSOS = [
    {
        nombre: "Operación y Programación CNC · Centro de Maquinado",
        control: "FANUC",
        fechas: "Fechas por confirmar",
        horario: "Por confirmar",
        sede: "Querétaro, Qro.",
        cupo: 10,
        lugares: null,
        costo: "",
        estado: "proximamente"
    }
];

(function renderCursos() {
    const list = document.getElementById('cursosList');
    const sel = document.getElementById('studentCourse');
    const badge = { abierto: ['Inscripciones abiertas', 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'],
                    proximamente: ['Próximamente', 'bg-blue-500/15 text-blue-300 border-blue-500/30'],
                    lleno: ['Cupo lleno', 'bg-red-500/15 text-red-300 border-red-500/30'] };
    const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
    if (!PROXIMOS_CURSOS.length) {
        list.innerHTML = '<p class="text-slate-400 text-sm">Muy pronto publicaremos las próximas fechas. Escríbenos por WhatsApp para apartar tu lugar.</p>';
    }
    PROXIMOS_CURSOS.forEach((c, i) => {
        const b = badge[c.estado] || badge.proximamente;
        const full = c.estado === 'lleno';
        const lugares = c.lugares != null ? `<span><i class="fa-solid fa-user-group text-blue-400 mr-2"></i>${esc(c.lugares)} de ${esc(c.cupo)} lugares disponibles</span>` : `<span><i class="fa-solid fa-user-group text-blue-400 mr-2"></i>Cupo: ${esc(c.cupo)} personas</span>`;
        list.insertAdjacentHTML('beforeend', `
        <div class="bg-[#0f2744]/50 p-6 rounded-2xl border border-slate-800 hover:border-blue-500/50 transition">
            <div class="flex flex-wrap items-start justify-between gap-3 mb-4">
                <div>
                    <h4 class="text-white font-bold text-base uppercase">${esc(c.nombre)}</h4>
                    ${c.control ? `<span class="text-xs text-slate-400 font-semibold uppercase tracking-wider">Control ${esc(c.control)}</span>` : ''}
                </div>
                <span class="text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full border ${b[1]}">${b[0]}</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-slate-300 mb-5">
                <span><i class="fa-solid fa-calendar text-blue-400 mr-2"></i>${esc(c.fechas)}</span>
                <span><i class="fa-solid fa-clock text-blue-400 mr-2"></i>${esc(c.horario)}</span>
                <span><i class="fa-solid fa-location-dot text-blue-400 mr-2"></i>${esc(c.sede)}</span>
                ${lugares}
                ${c.costo ? `<span class="sm:col-span-2 text-blue-300 font-bold"><i class="fa-solid fa-tag text-blue-400 mr-2"></i>${esc(c.costo)}</span>` : ''}
            </div>
            <button type="button" ${full ? 'disabled' : ''} data-curso="${i}" class="w-full sm:w-auto px-6 py-3 ${full ? 'bg-slate-700 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'} text-white font-bold text-xs uppercase tracking-wider rounded-xl transition">
                ${full ? 'Cupo lleno' : 'Apartar mi lugar'}
            </button>
        </div>`);
        const opt = document.createElement('option');
        opt.value = `${c.nombre} (${c.fechas})`; opt.textContent = `${c.nombre} · ${c.fechas}`; opt.disabled = full;
        sel.appendChild(opt);
    });
    const other = document.createElement('option'); other.value = 'Quiero información de otras fechas'; other.textContent = 'Quiero información de otras fechas'; sel.appendChild(other);
    list.addEventListener('click', e => {
        const btn = e.target.closest('[data-curso]'); if (!btn) return;
        sel.selectedIndex = +btn.dataset.curso;
        document.getElementById('enrollmentForm').scrollIntoView({ behavior: 'smooth', block: 'start' });
        setTimeout(() => document.getElementById('studentName').focus({ preventScroll: true }), 600);
    });
})();

(function privacidad() {
    const btn = document.getElementById('privToggle'), body = document.getElementById('privBody'), chev = document.getElementById('privChevron');
    const set = open => { body.hidden = !open; btn.setAttribute('aria-expanded', open); btn.querySelector('span').textContent = open ? 'Ocultar Aviso de Privacidad' : 'Leer Aviso de Privacidad'; chev.style.transform = open ? 'rotate(180deg)' : ''; };
    btn.addEventListener('click', () => set(body.hidden));
    document.querySelectorAll('a[href="#privacidad"]').forEach(a => a.addEventListener('click', () => set(true)));
    if (location.hash === '#privacidad') set(true);
})();

function handleEnrollmentSubmit(e) {
    e.preventDefault();
    const name = document.getElementById('studentName').value;
    const phone = document.getElementById('studentPhone').value;
    const age = document.getElementById('studentAge').value;
    const knowledge = document.getElementById('studentKnowledge').value;
    const occupation = document.getElementById('studentOccupation').value;
    const course = document.getElementById('studentCourse').value;

    // Uso de %0A para saltos de línea limpios en WhatsApp Web y App
    const text = `Hola, deseo solicitar mi inscripción al Curso de Operación de CNC en Querétaro.%0A%0A` +
                 `*Curso:* ${encodeURIComponent(course)}%0A` +
                 `*Nombre:* ${encodeURIComponent(name)}%0A` +
                 `*Teléfono:* ${encodeURIComponent(phone)}%0A` +
                 `*Edad:* ${encodeURIComponent(age)} años%0A` +
                 `*Conocimientos previos:* ${encodeURIComponent(knowledge)}%0A` +
                 `*Ocupación:* ${encodeURIComponent(occupation)}`;
    
    window.open(`https://wa.me/524421791648?text=${text}`, '_blank', 'noopener,noreferrer');
}

document.getElementById('enrollmentForm').addEventListener('submit', handleEnrollmentSubmit);

(function () {
    const frame = document.getElementById('simFrame');
    function fitHeight() {
        try {
            const d = frame.contentDocument;
            if (!d || !d.body || document.fullscreenElement === frame) return;
            const h = Math.ceil(d.body.getBoundingClientRect().height + 2);
            if (Math.abs(h - frame.offsetHeight) > 3) frame.style.height = h + 'px';
        } catch (e) {}
    }
    frame.src = 'simulador.html';
    let simHidden = false;
    frame.addEventListener('load', function () {
        try { frame.contentWindow.__simHidden = simHidden; } catch (e) {}
        fitHeight();
        try { new frame.contentWindow.ResizeObserver(fitHeight).observe(frame.contentDocument.body); } catch (e) {}
    });
    window.addEventListener('resize', fitHeight);
    try {
        new IntersectionObserver(function (es) {
            simHidden = !es[0].isIntersecting;
            try { frame.contentWindow.__simHidden = simHidden; } catch (e) {}
        }, { rootMargin: '200px' }).observe(frame);
    } catch (e) {}
    document.addEventListener('fullscreenchange', function () {
        if (!document.fullscreenElement) setTimeout(fitHeight, 100);
        else frame.style.height = '100%';
    });
    document.getElementById('simFullBtn').addEventListener('click', function () {
        if (frame.requestFullscreen) frame.requestFullscreen();
        else if (frame.webkitRequestFullscreen) frame.webkitRequestFullscreen();
    });
})();
