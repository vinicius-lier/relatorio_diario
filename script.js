// ===================================================================================
// SUPABASE IMPORT
// ===================================================================================
import { supabase } from "./supabase.js";

// Detecta página atual
const page = document.body.dataset.page;

// ===================================================================================
// FUNÇÕES GERAIS
// ===================================================================================

// Salvar rota no Supabase + foto
async function salvarRota() {

    const dataEscala = document.getElementById("dataEscala")?.value || "";
    const horaEscala = document.getElementById("horaEscala")?.value || "";
    const escala = document.getElementById("escala")?.value || "";
    const rota = document.getElementById("rota")?.value || "";
    const romaneio = document.getElementById("romaneio")?.value || "";
    const doca = document.getElementById("doca")?.value || "";
    const pacotesApp = Number(document.getElementById("pacotesApp")?.value || 0);
    const pacotesReal = Number(document.getElementById("pacotesReal")?.value || 0);
    const fotoFile = document.getElementById("fotoEscala")?.files[0] || null;

    if (!dataEscala || !rota || !romaneio) {
        alert("Preencha os campos obrigatórios.");
        return;
    }

    // ------------------------------------------------------
    // 1️⃣ Upload da imagem (se existir)
    // ------------------------------------------------------

    let fotoEscalaURL = "";

    if (fotoFile) {
        const filePath = `rotas_abertas/${Date.now()}_${fotoFile.name}`;

        const { error: uploadError } = await supabase.storage
            .from("uploads")
            .upload(filePath, fotoFile);

        if (uploadError) {
            console.error(uploadError);
            alert("Erro no upload da foto.");
            return;
        }

        // Gerar URL pública da imagem
        const { data: urlResult } = supabase.storage
            .from("uploads")
            .getPublicUrl(filePath);

        fotoEscalaURL = urlResult.publicUrl;
    }

    // ------------------------------------------------------
    // 2️⃣ Inserir rota no banco
    // ------------------------------------------------------

    const { error } = await supabase
        .from("rotas")
        .insert([
            {
                dataEscala,
                horaEscala,
                escala,
                rota,
                romaneio,
                doca,
                pacotesApp,
                pacotesReal,
                fotoEscalaURL,
                status: "aberta",
                criadoEm: new Date().toISOString()
            }
        ]);

    if (error) {
        console.error(error);
        alert("Erro ao salvar rota.");
        return;
    }

    alert("Rota salva!");
    window.location.href = "finalizar-rota.html";
}

// Upload de foto no fechamento
async function uploadFotoFechamento(file) {

    let fotoFechamentoURL = "";

    if (file) {
        const extensao = file.name.split(".").pop().toLowerCase();
        const filePath = `rotas_fechadas/${Date.now()}.${extensao}`;

        const { error: uploadError } = await supabase.storage
            .from("uploads")
            .upload(filePath, file, {
                contentType: file.type
            });

        if (uploadError) {
            console.error(uploadError);
            alert("Erro no upload da foto de fechamento.");
            return null;
        }

        const { data: urlResult } = supabase.storage
            .from("uploads")
            .getPublicUrl(filePath);

        fotoFechamentoURL = urlResult.publicUrl;
    }

    return fotoFechamentoURL;
}


// Carregar rotas abertas no select (para fechar rota)
async function carregarRotasAbertas() {

    const select = document.getElementById("rotaAberta");
    if (!select) return;

    const { data, error } = await supabase
        .from("rotas")
        .select("rota_id, rota, romaneio")
        .eq("status", "aberta")
        .order("criadoEm", { ascending: false });

    if (error) {
        console.error(error);
        return;
    }

    select.innerHTML = "<option value=''>Selecionar rota</option>";

    data.forEach(r => {
        const opt = document.createElement("option");
        opt.value = r.rota_id;
        opt.textContent = `${r.rota} — ${r.romaneio}`;
        select.appendChild(opt);
    });
}


// Buscar rotas (dashboard)
async function carregarRotas() {
    const lista = document.getElementById("listaDashboard");
    if (!lista) return;

    const { data, error } = await supabase
        .from("rotas")
        .select("*")
        .order("criadoEm", { ascending: false });

    if (error) {
        console.error(error);
        return;
    }

    lista.innerHTML = "";

    data.forEach(r => {
        const item = document.createElement("div");
        item.className = "route-item";

        const status = (r.status || "-").toLowerCase();
        const statusLabel = r.status || "-";
        const statusClass = status === "finalizada" ? "status-finalizada" : "status-aberta";

        item.innerHTML = `
            <div class="route-icon">
                <span class="material-symbols-rounded">local_shipping</span>
            </div>
            <div class="route-info">
                <span class="route-label">Rota</span>
                <strong class="route-name">${r.rota || "-"}</strong>
            </div>
            <div class="route-status ${statusClass}">
                ${statusLabel}
            </div>
        `;

        lista.appendChild(item);
    });
}


// Finalizar rota completo
async function finalizarRota() {

    // Campos do HTML
    const rotaSelect = document.getElementById("rotaAberta");
    const ocorrenciasRota = document.getElementById("ocorrenciasRota")?.value || "";
    const pacotesRecusados = document.getElementById("pacotesRecusados")?.value || "";
    const pacotesRecusadosQtd = Number(document.getElementById("pacotesRecusadosQtd")?.value || 0);
    const insucessos = document.getElementById("insucessos")?.value || "";
    const pacotesInsucessoQtd = Number(document.getElementById("pacotesInsucessoQtd")?.value || 0);
    const ordens = document.getElementById("ordens")?.value || "";
    const salvarOcorrencia = document.getElementById("salvarOcorrenciaFechamento")?.checked;
    
    const rotaID = rotaSelect?.value;

    if (!rotaID) {
        alert("Selecione uma rota.");
        return;
    }

    const fotoFile = document.getElementById("fotoFechamento")?.files[0] || null;
    const fotoFechamentoURL = await uploadFotoFechamento(fotoFile);

    // Fechar rota no Supabase
    const { error } = await supabase
        .from("rotas")
        .update({
            status: "finalizada",
            fechadoEm: new Date().toISOString(),
            ocorrenciasRota,
            pacotesRecusados,
            pacotesRecusadosQtd,
            insucessos,
            pacotesInsucessoQtd,
            ordens,
            fotoFechamentoURL
        })
        .eq("rota_id", rotaID);

    if (error) {
        console.error(error);
        alert("Erro ao fechar rota.");
        return;
    }

    let ocorrenciaErro = null;
    if (salvarOcorrencia && ocorrenciasRota.trim()) {
        const rotaRelacionado = rotaSelect?.selectedOptions?.[0]?.textContent || "";
        const { error: ocorrenciaError } = await supabase
            .from("ocorrencias")
            .insert([{
                data: new Date().toISOString().slice(0, 10),
                tipo: "rota",
                titulo: "Ocorrência de rota",
                rotaRelacionado,
                descricao: ocorrenciasRota,
                criadoEm: new Date().toISOString()
            }]);

        if (ocorrenciaError) {
            console.error(ocorrenciaError);
            ocorrenciaErro = ocorrenciaError;
        }
    }

    if (ocorrenciaErro) {
        alert("Rota finalizada, mas a ocorrência não foi salva.");
    } else {
        alert("Rota finalizada com sucesso!");
    }
    window.location.href = "dashboard.html";
}

async function carregarOcorrenciasSelect() {
    const select = document.getElementById("ocorrenciaExistente");
    const textarea = document.getElementById("ocorrenciasRota");
    if (!select || !textarea) return;

    let { data, error } = await supabase
        .from("ocorrencias")
        .select("*")
        .order("criadoEm", { ascending: false })
        .limit(50);

    if (error) {
        console.error(error);
        const retry = await supabase
            .from("ocorrencias")
            .select("*")
            .limit(50);
        data = retry.data;
        error = retry.error;
    }

    if (error) {
        console.error(error);
        return;
    }

    select.innerHTML = "<option value=''>Selecionar ocorrência</option>";

    (data || []).forEach((oc, index) => {
        const info = normalizarOcorrencia(oc);
        const opt = document.createElement("option");
        opt.value = info.id || String(index + 1);
        opt.dataset.text = info.descricao || "";
        opt.textContent = info.titulo
            ? `${info.titulo}${info.rota ? ` — ${info.rota}` : ""}`
            : `Ocorrência ${index + 1}`;
        select.appendChild(opt);
    });

    select.onchange = () => {
        const option = select.selectedOptions?.[0];
        const texto = option?.dataset?.text || "";
        if (texto) {
            textarea.value = texto;
        }
    };
}



// ===================================================================================
// EVENTOS POR PÁGINA
// ===================================================================================

if (page === "rota-inicio") {
    document.getElementById("btnAbrirRota")?.addEventListener("click", salvarRota);
}

if (page === "dashboard") {
    carregarRotas();
    carregarDashboard();
    initRelatorioDashboard();
}

if (page === "rota-finalizar") {
    carregarRotasAbertas();
    carregarOcorrenciasSelect();
    document.getElementById("btnFecharRota")?.addEventListener("click", finalizarRota);
}

if (page === "mensagens") {
    initMensagens();
}

if (page === "ocorrencias") {
    initOcorrencias();
}

console.log("script.js carregado com Supabase ✅");

// ===================================================================================
// DASHBOARD — SUPABASE
// ===================================================================================

async function carregarDashboard() {

    // -----------------------------
    // 1️⃣ TOTAL DE ROTAS FINALIZADAS
    // -----------------------------
    const { data: rotasFinalizadas, error: rotasError } = await supabase
        .from("rotas")
        .select("*")
        .eq("status", "finalizada");

    if (rotasError) {
        console.error(rotasError);
        return;
    }

    const rotasValidas = (rotasFinalizadas || []).filter(r => {
        const pacotes = Number(r.pacotes_real ?? r.pacotesReal ?? 0);
        return pacotes > 0;
    });

    const totalRotasFinalizadas = rotasValidas.length;
    document.getElementById("dashTotalRotas").textContent = totalRotasFinalizadas;

    // -----------------------------
    // 2️⃣ SALDO PREVISTO
    // -----------------------------
    const VALOR_POR_ROTA = 130;
    const valorPrevisto = totalRotasFinalizadas * VALOR_POR_ROTA;
    document.getElementById("dashValorTotal").textContent =
        valorPrevisto.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

    // -----------------------------
    // 3️⃣ TOTAL DE PACOTES ENTREGUES
    // -----------------------------
    let totalPacotesReais = 0;
    let totalInsucessos = 0;
    rotasValidas.forEach(r => {
        const pacotes = Number(r.pacotes_real ?? r.pacotesReal ?? 0);
        if (pacotes > 0) {
            totalPacotesReais += pacotes;
        }
        const recusados = Number(r.pacotesRecusadosQtd ?? 0);
        const insucessos = Number(r.pacotesInsucessoQtd ?? 0);
        totalInsucessos += recusados + insucessos;
    });

    document.getElementById("dashTotalPacotes").textContent = totalPacotesReais;
    document.getElementById("dashTotalInsucessos").textContent = totalInsucessos;

    // -----------------------------
    // 4️⃣ TOTAL DE PNR ABERTOS
    // -----------------------------
    const { data: pnrAbertos } = await supabase
        .from("pnr")
        .select("*")
        .eq("statusPNR", "em_andamento");

    const dashPnrEl = document.getElementById("dashPnrAbertos");
    if (dashPnrEl) {
        dashPnrEl.textContent = pnrAbertos?.length || 0;
    }

    // -----------------------------
    // 5️⃣ GRÁFICO — ÚLTIMOS 30 DIAS
    // -----------------------------
    const labels = [];
    const valores = [];

    rotasValidas.slice(0, 30).forEach(r => {
        labels.push(r.dataEscala || "-");
        valores.push(Number(r.pacotes_real ?? r.pacotesReal ?? 0));
    });

    const ctx = document.getElementById("pacotesChart");

    if (ctx) {
        new Chart(ctx, {
            type: "bar",
            data: {
                labels,
                datasets: [{
                    label: "Pacotes por rota",
                    data: valores
                }]
            }
        });
    }
}

// ===================================================================================
// RELATÓRIO DIÁRIO (PDF)
// ===================================================================================

async function gerarRelatorioPDF(dataSelecionada) {
    const jsPDF = window.jspdf?.jsPDF;
    if (!jsPDF) {
        alert("jsPDF não carregado.");
        return;
    }

    const dataRelatorio = dataSelecionada || new Date().toISOString().slice(0, 10);
    const inicio = new Date(`${dataRelatorio}T00:00:00`);
    const fim = new Date(`${dataRelatorio}T23:59:59.999`);

    const { data, error } = await supabase
        .from("rotas")
        .select("romaneio, pacotesReal, ordens, fechadoEm")
        .eq("status", "finalizada")
        .gte("fechadoEm", inicio.toISOString())
        .lte("fechadoEm", fim.toISOString())
        .order("fechadoEm", { ascending: true });

    if (error) {
        console.error(error);
        alert("Erro ao gerar relatório.");
        return;
    }

    const rotas = data || [];
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text("Relatório Diário de Rotas", 14, 18);
    doc.setFontSize(11);
    doc.text(`Data: ${dataRelatorio}`, 14, 26);

    let y = 36;
    let totalPacotes = 0;

    if (!rotas.length) {
        doc.text("Nenhuma rota finalizada no período.", 14, y);
        doc.save(`relatorio_${dataRelatorio}.pdf`);
        return;
    }

    rotas.forEach((r, index) => {
        const pacotes = Number(r.pacotesReal ?? 0);
        totalPacotes += pacotes > 0 ? pacotes : 0;

        const titulo = `${index + 1}. Romaneio: ${r.romaneio || "-"}`;
        const pacotesLinha = `Pacotes entregues: ${pacotes || 0}`;
        const ordensLinha = r.ordens ? `Ordens: ${r.ordens}` : "Ordens: -";
        const linhasOrdens = doc.splitTextToSize(ordensLinha, 180);

        if (y > 260) {
            doc.addPage();
            y = 18;
        }

        doc.text(titulo, 14, y);
        y += 6;
        doc.text(pacotesLinha, 14, y);
        y += 6;
        doc.text(linhasOrdens, 14, y);
        y += 10;
    });

    if (y > 260) {
        doc.addPage();
        y = 18;
    }

    doc.setFontSize(12);
    doc.text(`Total de rotas: ${rotas.length}`, 14, y);
    y += 6;
    doc.text(`Total de pacotes: ${totalPacotes}`, 14, y);

    doc.save(`relatorio_${dataRelatorio}.pdf`);
}

function initRelatorioDashboard() {
    const btn = document.getElementById("btnRelatorioDia");
    const input = document.getElementById("dataRelatorio");
    if (!btn || !input) return;

    if (!input.value) {
        input.value = new Date().toISOString().slice(0, 10);
    }

    btn.addEventListener("click", () => {
        gerarRelatorioPDF(input.value);
    });
}

// ===================================================================================
// MENSAGENS PRONTAS
// ===================================================================================

function preencherTemplateMensagem(template, dados) {
    return template
        .replace(/\{\{\s*romaneio\s*\}\}/gi, dados.romaneio || "-")
        .replace(/\{\{\s*pacotes_real\s*\}\}/gi, String(dados.pacotes_real ?? 0))
        .replace(/\{\{\s*ordens\s*\}\}/gi, dados.ordens || "-")
        .replace(/\{\{\s*pessoa\s*\}\}/gi, dados.pessoa || "-")
        .replace(/\{\{\s*documento\s*\}\}/gi, dados.documento || "-")
        .replace(/\{\{\s*data_solucao\s*\}\}/gi, dados.data_solucao || "-");
}

function copiarTexto(texto) {
    if (navigator.clipboard?.writeText) {
        return navigator.clipboard.writeText(texto);
    }

    const textarea = document.createElement("textarea");
    textarea.value = texto;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    textarea.remove();
    return Promise.resolve();
}

async function carregarContextoMensagem() {
    const { data, error } = await supabase
        .from("rotas")
        .select("romaneio, pacotesReal, ordens, fechadoEm")
        .eq("status", "finalizada")
        .order("fechadoEm", { ascending: false })
        .limit(1);

    if (error) {
        console.error(error);
        return null;
    }

    return data?.[0] || null;
}

async function initMensagens() {
    const cards = document.querySelectorAll("[data-template]");
    if (!cards.length) return;

    const contexto = await carregarContextoMensagem();
    const dadosBase = {
        romaneio: contexto?.romaneio || "-",
        pacotes_real: Number(contexto?.pacotesReal ?? 0),
        ordens: contexto?.ordens || "-"
    };

    const inputNome = document.getElementById("pnrNome");
    const inputDocumento = document.getElementById("pnrDocumento");
    const inputData = document.getElementById("pnrDataSolucao");

    if (inputData && !inputData.value) {
        inputData.value = new Date().toISOString().slice(0, 10);
    }

    const renderizarMensagens = () => {
        const dados = {
            ...dadosBase,
            pessoa: inputNome?.value || "",
            documento: inputDocumento?.value || "",
            data_solucao: inputData?.value || ""
        };

        cards.forEach(card => {
            const template = card.dataset.template || "";
            const textarea = card.querySelector(".message-text");
            const btnCopiar = card.querySelector(".btn-copy");
            const btnWhatsapp = card.querySelector(".btn-whatsapp");
            const inputTelefone = card.querySelector(".whatsapp-number");

            if (!textarea || !btnCopiar || !btnWhatsapp || !inputTelefone) return;

            const texto = preencherTemplateMensagem(template, dados);
            textarea.value = texto;

            btnCopiar.onclick = async () => {
                await copiarTexto(texto);
                btnCopiar.textContent = "Copiado!";
                setTimeout(() => {
                    btnCopiar.textContent = "Copiar";
                }, 1200);
            };

            btnWhatsapp.onclick = () => {
                const numero = inputTelefone.value.replace(/\D/g, "");
                if (!numero) {
                    alert("Informe o número de telefone.");
                    return;
                }
                const url = `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
                window.open(url, "_blank");
            };
        });
    };

    renderizarMensagens();

    inputNome?.addEventListener("input", renderizarMensagens);
    inputDocumento?.addEventListener("input", renderizarMensagens);
    inputData?.addEventListener("input", renderizarMensagens);
}

// ===================================================================================
// OCORRÊNCIAS
// ===================================================================================

function normalizarOcorrencia(oc) {
    return {
        id: oc.id || oc.ocorrencia_id || oc.ocorrenciaId || null,
        data: oc.data || oc.dataOcorrencia || oc.data_ocorrencia || "",
        tipo: oc.tipo || oc.tipoOcorrencia || "",
        titulo: oc.titulo || oc.tituloOcorrencia || "",
        rota: oc.rotaRelacionado || oc.rota || oc.rota_relacionado || "",
        descricao: oc.descricao || oc.descricaoOcorrencia || oc.ocorrencia || "",
        foto: oc.fotoURL || oc.fotoOcorrenciaURL || oc.foto || oc.foto_ocorrencia_url || ""
    };
}

function formatarMensagemOcorrencia(oc) {
    const info = normalizarOcorrencia(oc);
    const linhas = [
        "⚠️ OCORRÊNCIA",
        info.titulo ? `Título: ${info.titulo}` : null,
        info.tipo ? `Tipo: ${info.tipo}` : null,
        info.rota ? `Rota: ${info.rota}` : null,
        info.descricao ? `Descrição: ${info.descricao}` : null,
        info.foto ? `Foto: ${info.foto}` : null
    ].filter(Boolean);
    return linhas.join("\n");
}

function parseTelefonesOcorrencia() {
    const input = document.getElementById("telefonesOcorrencia");
    const bruto = input?.value || "";
    return bruto
        .split(",")
        .map(v => v.replace(/\D/g, ""))
        .filter(Boolean);
}

async function uploadFotoOcorrencia(file) {
    let fotoURL = "";
    if (!file) return fotoURL;

    const extensao = file.name.split(".").pop().toLowerCase();
    const filePath = `ocorrencias/${Date.now()}.${extensao}`;

    const { error: uploadError } = await supabase.storage
        .from("uploads")
        .upload(filePath, file, {
            contentType: file.type
        });

    if (uploadError) {
        console.error(uploadError);
        alert("Erro no upload da foto da ocorrência.");
        return null;
    }

    const { data: urlResult } = supabase.storage
        .from("uploads")
        .getPublicUrl(filePath);

    fotoURL = urlResult.publicUrl;
    return fotoURL;
}

async function salvarOcorrencia() {
    const dataOcorrencia = document.getElementById("dataOcorrencia")?.value || "";
    const tipoOcorrencia = document.getElementById("tipoOcorrencia")?.value || "";
    const tituloOcorrencia = document.getElementById("tituloOcorrencia")?.value || "";
    const rotaRelacionado = document.getElementById("rotaRelacionado")?.value || "";
    const descricaoOcorrencia = document.getElementById("descricaoOcorrencia")?.value || "";
    const fotoFile = document.getElementById("fotoOcorrencia")?.files[0] || null;

    if (!tituloOcorrencia || !descricaoOcorrencia) {
        alert("Preencha título e descrição.");
        return;
    }

    const fotoOcorrenciaURL = await uploadFotoOcorrencia(fotoFile);
    if (fotoOcorrenciaURL === null) return;

    const { error } = await supabase
        .from("ocorrencias")
        .insert([{
            data: dataOcorrencia,
            tipo: tipoOcorrencia,
            titulo: tituloOcorrencia,
            rotaRelacionado,
            descricao: descricaoOcorrencia,
            fotoURL: fotoOcorrenciaURL,
            criadoEm: new Date().toISOString()
        }]);

    if (error) {
        console.error(error);
        alert("Erro ao salvar ocorrência.");
        return;
    }

    alert("Ocorrência salva!");
    document.getElementById("descricaoOcorrencia").value = "";
    document.getElementById("tituloOcorrencia").value = "";
    document.getElementById("fotoOcorrencia").value = "";
    carregarOcorrencias();
}

async function carregarOcorrencias() {
    const lista = document.getElementById("listaOcorrencias");
    if (!lista) return;
    const select = document.getElementById("ocorrenciaSelecionada");

    let { data, error } = await supabase
        .from("ocorrencias")
        .select("*")
        .order("criadoEm", { ascending: false });

    if (error) {
        console.error(error);
        const retry = await supabase
            .from("ocorrencias")
            .select("*");
        data = retry.data;
        error = retry.error;
    }

    if (error) {
        console.error(error);
        return;
    }

    ocorrenciasCache = data || [];
    lista.innerHTML = "";
    if (select) {
        select.innerHTML = "<option value=''>Última ocorrência</option>";
    }

    (ocorrenciasCache || []).forEach((oc, index) => {
        const info = normalizarOcorrencia(oc);
        if (select) {
            const opt = document.createElement("option");
            opt.value = String(index);
            opt.textContent = info.titulo
                ? `${info.titulo}${info.rota ? ` • ${info.rota}` : ""}`
                : `Ocorrência ${index + 1}`;
            select.appendChild(opt);
        }
        const card = document.createElement("div");
        card.className = "ocorrencia-item";

        card.innerHTML = `
            <div class="ocorrencia-icon">
                <span class="material-symbols-rounded">report</span>
            </div>
            <div class="ocorrencia-info">
                <strong class="ocorrencia-title">${info.titulo || "Ocorrência"}</strong>
                <span class="ocorrencia-meta">${info.tipo || "outros"}${info.rota ? ` • ${info.rota}` : ""}</span>
            </div>
            <div class="ocorrencia-actions">
                <button class="btn-secondary btn-copy-oc">Copiar</button>
                <button class="btn-primary btn-whatsapp-oc">WhatsApp</button>
            </div>
        `;

        const texto = formatarMensagemOcorrencia(oc);
        card.querySelector(".btn-copy-oc").addEventListener("click", async () => {
            await copiarTexto(texto);
        });

        card.querySelector(".btn-whatsapp-oc").addEventListener("click", () => {
            const numeros = parseTelefonesOcorrencia();
            if (!numeros.length) {
                alert("Informe pelo menos um telefone.");
                return;
            }
            numeros.forEach(numero => {
                const url = `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
                window.open(url, "_blank");
            });
        });

        lista.appendChild(card);
    });
}

async function obterOcorrenciaSelecionada() {
    const select = document.getElementById("ocorrenciaSelecionada");
    const indice = select?.value;
    if (indice && ocorrenciasCache[Number(indice)]) {
        return ocorrenciasCache[Number(indice)];
    }
    return obterUltimaOcorrencia();
}

async function gerarRelatorioOcorrenciasPDF() {
    const jsPDF = window.jspdf?.jsPDF;
    if (!jsPDF) {
        alert("jsPDF não carregado.");
        return;
    }

    let { data, error } = await supabase
        .from("ocorrencias")
        .select("*")
        .order("criadoEm", { ascending: false })
        .limit(50);

    if (error) {
        console.error(error);
        const retry = await supabase
            .from("ocorrencias")
            .select("*")
            .limit(50);
        data = retry.data;
        error = retry.error;
    }

    if (error) {
        console.error(error);
        alert("Erro ao gerar relatório de ocorrências.");
        return;
    }

    const ocorrencias = data || [];
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text("Relatório de Ocorrências", 14, 18);
    doc.setFontSize(11);
    doc.text(`Gerado em: ${new Date().toISOString().slice(0, 10)}`, 14, 26);

    let y = 36;
    if (!ocorrencias.length) {
        doc.text("Nenhuma ocorrência registrada.", 14, y);
        doc.save("relatorio_ocorrencias.pdf");
        return;
    }

    ocorrencias.forEach((oc, index) => {
        const info = normalizarOcorrencia(oc);
        const titulo = `${index + 1}. ${info.titulo || "Ocorrência"}`;
        const meta = `${info.tipo || "outros"}${info.rota ? ` • ${info.rota}` : ""}`;
        const linhasDescricao = doc.splitTextToSize(info.descricao || "-", 180);

        if (y > 260) {
            doc.addPage();
            y = 18;
        }

        doc.text(titulo, 14, y);
        y += 6;
        doc.text(meta, 14, y);
        y += 6;
        doc.text(linhasDescricao, 14, y);
        y += 10;
    });

    doc.save("relatorio_ocorrencias.pdf");
}

async function obterUltimaOcorrencia() {
    let { data, error } = await supabase
        .from("ocorrencias")
        .select("*")
        .order("criadoEm", { ascending: false })
        .limit(1);

    if (error) {
        console.error(error);
        const retry = await supabase
            .from("ocorrencias")
            .select("*")
            .limit(1);
        data = retry.data;
        error = retry.error;
    }

    if (error) {
        console.error(error);
        return null;
    }

    return data?.[0] || null;
}

let ocorrenciasCache = [];

function initOcorrencias() {
    const dataInput = document.getElementById("dataOcorrencia");
    if (dataInput && !dataInput.value) {
        dataInput.value = new Date().toISOString().slice(0, 10);
    }

    document.getElementById("btnSalvarOcorrencia")?.addEventListener("click", salvarOcorrencia);
    document.getElementById("btnRelatorioOcorrencias")?.addEventListener("click", gerarRelatorioOcorrenciasPDF);
    document.getElementById("btnCopiarOcorrenciaWhatsapp")?.addEventListener("click", async () => {
        const ocorrencia = await obterOcorrenciaSelecionada();
        if (!ocorrencia) {
            alert("Nenhuma ocorrência encontrada.");
            return;
        }
        await copiarTexto(formatarMensagemOcorrencia(ocorrencia));
    });
    document.getElementById("btnEnviarOcorrenciaWhatsapp")?.addEventListener("click", async () => {
        const ocorrencia = await obterOcorrenciaSelecionada();
        if (!ocorrencia) {
            alert("Nenhuma ocorrência encontrada.");
            return;
        }
        const numeros = parseTelefonesOcorrencia();
        if (!numeros.length) {
            alert("Informe pelo menos um telefone.");
            return;
        }
        const texto = formatarMensagemOcorrencia(ocorrencia);
        numeros.forEach(numero => {
            const url = `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
            window.open(url, "_blank");
        });
    });

    carregarOcorrencias();
}
