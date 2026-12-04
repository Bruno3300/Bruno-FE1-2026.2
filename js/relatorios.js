import {
    lerDados,
    carregarClientes,
    buscarClientePorId,
    atualizarCliente,
    carregarPedidos,
    atualizarStatusPedido,
    carregarMensagens,
    marcarMensagemLida
} from './storage.js';

import { baixarCsv } from './utils.js';
import { produtos } from '../data/produtos.js';


// Elementos do relatório de clientes
const listaClientes = document.getElementById('lista-clientes');
const totalClientes = document.getElementById('total-clientes');
const termoCliente = document.getElementById('termo-cliente');
const criterioCliente = document.getElementById('criterio-cliente');
const botaoAnterior = document.getElementById('pagina-anterior');
const botaoProxima = document.getElementById('pagina-proxima');
const paginaAtual = document.getElementById('pagina-atual');

// Elementos do relatório de compras
const listaCompras = document.getElementById('lista-compras');

// Modal de compra
const modalCompra = document.getElementById('modal-compra');
const detalhesCompra = document.getElementById('detalhes-compra');
const statusCompra = document.getElementById('status-compra');
const salvarStatusCompra = document.getElementById('salvar-status-compra');
const mensagemModal = document.getElementById('mensagem-modal');
let pedidoSelecionado = null;


// Controle da tabela de clientes
let clientes = [];
let clientesFiltrados = [];
let pagina = 1;
const limitePorPagina = 10;

let ordemCrescente = true;

let imprimindo = false;


// CLIENTES

function carregarRelatorioClientes() {
    clientes = carregarClientes();
    clientesFiltrados = [...clientes];

    atualizarTabelaClientes();
}

function ehAdmin(cliente) {
    return cliente.perfil === 'admin' ||
        cliente.tipo === 'admin' ||
        cliente.admin === true;
}

function alternarBloqueio(id) {
    const cliente = clientes.find(c => String(c.id) === String(id));

    if (!cliente || ehAdmin(cliente)) {
        return;
    }

    cliente.bloqueado = !cliente.bloqueado;

    if (atualizarCliente(cliente)) {
        clientes = carregarClientes();
        buscarClientes();
    }
}

function atualizarTabelaClientes() {
    listaClientes.innerHTML = '';

    const total = clientesFiltrados.length;
    const totalPaginas = Math.ceil(total / limitePorPagina);

    totalClientes.textContent = `Total de clientes: ${total}`;

    if (total === 0) {
        listaClientes.innerHTML = `
            <tr>
                <td colspan="5">Nenhum cliente encontrado.</td>
            </tr>
        `;

        pagina = 1;
        paginaAtual.textContent = 'Página 0 de 0';
        botaoAnterior.disabled = true;
        botaoProxima.disabled = true;
        return;
    }

    if (pagina > totalPaginas) {
        pagina = totalPaginas;
    }

    const inicio = (pagina - 1) * limitePorPagina;
    const clientesPagina = imprimindo
        ? clientesFiltrados
        : clientesFiltrados.slice(inicio, inicio + limitePorPagina);

    clientesPagina.forEach(cliente => {
        const linha = document.createElement('tr');

        const colunaId = document.createElement('th');
        colunaId.scope = 'row';
        colunaId.append(destacarTermo(cliente.id, termoCliente.value));

        const colunaNome = document.createElement('td');
        colunaNome.append(destacarTermo(cliente.nome, termoCliente.value));

        const colunaEmail = document.createElement('td');
        colunaEmail.append(destacarTermo(cliente.email, termoCliente.value));

        const colunaCPF = document.createElement('td');
        colunaCPF.append(destacarTermo(cliente.cpf, termoCliente.value, true));

        const colunaAcesso = document.createElement('td');

        if (ehAdmin(cliente)) {
            colunaAcesso.textContent = 'Administrador';
        } else {
            const status = document.createElement('span');
            status.textContent = cliente.bloqueado ? 'Bloqueado ' : 'Ativo ';

            const botao = document.createElement('button');
            botao.type = 'button';
            botao.className = 'botao';
            botao.textContent = cliente.bloqueado ? 'Desbloquear' : 'Bloquear';
            botao.addEventListener('click', () => alternarBloqueio(cliente.id));

            colunaAcesso.append(status, botao);
        }

        linha.append(colunaId, colunaNome, colunaEmail, colunaCPF, colunaAcesso);
        listaClientes.appendChild(linha);
    });

    paginaAtual.textContent = `Página ${pagina} de ${totalPaginas}`;
    botaoAnterior.disabled = pagina === 1;
    botaoProxima.disabled = pagina === totalPaginas;
}

function normalizarTexto(texto) {
    return String(texto || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
}

function normalizarCPF(cpf) {
    return String(cpf || '').replace(/\D/g, '');
}

function destacarTermo(texto, termo, cpf = false) {
    const elemento = document.createElement('span');
    const valor = String(texto || '');

    if (!termo) {
        elemento.textContent = valor;
        return elemento;
    }

    const textoNormalizado = cpf
        ? normalizarCPF(valor)
        : normalizarTexto(valor);

    const termoNormalizado = cpf
        ? normalizarCPF(termo)
        : normalizarTexto(termo);

    if (!termoNormalizado) {
        elemento.textContent = valor;
        return elemento;
    }

    const indice = textoNormalizado.indexOf(termoNormalizado);

    if (indice === -1) {
        elemento.textContent = valor;
        return elemento;
    }

    let inicio = indice;
    let fim = indice + termoNormalizado.length;

    if (cpf) {
        const posicoesDigitos = [];

        for (let i = 0; i < valor.length; i++) {
            if (/\d/.test(valor[i])) {
                posicoesDigitos.push(i);
            }
        }

        inicio = posicoesDigitos[indice];
        fim = posicoesDigitos[indice + termoNormalizado.length - 1] + 1;
    }

    elemento.append(document.createTextNode(valor.slice(0, inicio)));

    const marca = document.createElement('mark');
    marca.textContent = valor.slice(inicio, fim);

    elemento.append(marca);
    elemento.append(document.createTextNode(valor.slice(fim)));

    return elemento;
}

function buscarClientes() {
    const termo = termoCliente.value.trim();
    const criterio = criterioCliente.value;

    clientesFiltrados = clientes.filter(cliente => {
        const valor = cliente[criterio] || '';

        if (criterio === 'cpf') {
            return normalizarCPF(valor).includes(normalizarCPF(termo));
        }

        return normalizarTexto(valor).includes(normalizarTexto(termo));
    });

    pagina = 1;
    atualizarTabelaClientes();
}


// Paginação
botaoAnterior.addEventListener('click', function () {
    if (pagina > 1) {
        pagina--;
        atualizarTabelaClientes();
    }
});

botaoProxima.addEventListener('click', function () {
    const totalPaginas = Math.ceil(
        clientesFiltrados.length / limitePorPagina
    );

    if (pagina < totalPaginas) {
        pagina++;
        atualizarTabelaClientes();
    }
});

termoCliente.addEventListener('input', buscarClientes);
criterioCliente.addEventListener('change', buscarClientes);

document.querySelector('#clientes form').addEventListener(
    'submit',
    function (evento) {
        evento.preventDefault();
        buscarClientes();
    }
);


// COMPRAS

function formatarMoeda(valor) {
    return Number(valor || 0).toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    });
}

function criarCelula(texto, tag = 'td') {
    const celula = document.createElement(tag);
    celula.textContent = texto;
    return celula;
}

function resumirPedido(pedido) {
    const itens = pedido.itens || [];

    return {
        cliente: pedido.cliente
            ? `${pedido.cliente.id} - ${pedido.cliente.nome}`
            : 'Cliente não identificado',
        produtos: itens.map(item => item.quantidade > 1
            ? `${item.nome} (${item.quantidade}x)`
            : item.nome
        ).join(', '),
        quantidade: itens.reduce(
            (total, item) => total + Number(item.quantidade || 0),
            0
        ),
        data: pedido.dataHora
            ? new Date(pedido.dataHora).toLocaleDateString('pt-BR')
            : '—'
    };
}

// Compras que atendem à busca atual (usada na tela e no CSV)
function obterComprasFiltradas() {
    const termo = document.getElementById('termo-compra').value.trim();
    const criterio = document.getElementById('criterio-compra').value;

    return carregarPedidos().filter(pedido => {
        if (!termo) {
            return true;
        }

        const resumo = resumirPedido(pedido);
        const termoNorm = normalizarTexto(termo);

        if (criterio === 'valor') {
            const valor = Number(pedido.total || 0).toFixed(2).replace('.', ',');
            return valor.includes(termo.replace(/[R$\s]/g, ''));
        }

        const campos = {
            id: pedido.id,
            cliente: resumo.cliente,
            data: resumo.data,
            produto: resumo.produtos
        };

        return normalizarTexto(campos[criterio]).includes(termoNorm);
    });
}

function carregarHistoricoCompras() {
    const pedidos = obterComprasFiltradas();

    listaCompras.innerHTML = '';

    if (pedidos.length === 0) {
        listaCompras.innerHTML = `
            <tr>
                <td colspan="8">Nenhuma compra encontrada.</td>
            </tr>
        `;
        return;
    }

    pedidos.forEach(pedido => {
        const linha = document.createElement('tr');
        const resumo = resumirPedido(pedido);

        linha.append(
            criarCelula(pedido.id, 'th'),
            criarCelula(resumo.cliente),
            criarCelula(resumo.produtos),
            criarCelula(String(resumo.quantidade)),
            criarCelula(formatarMoeda(pedido.total)),
            criarCelula(resumo.data),
            criarCelula(pedido.status || 'Sem status')
        );

        const colunaAcoes = document.createElement('td');
        const botaoDetalhes = document.createElement('button');
        botaoDetalhes.type = 'button';
        botaoDetalhes.className = 'botao';
        botaoDetalhes.textContent = 'Ver detalhes';
        botaoDetalhes.addEventListener('click', () => abrirDetalhesCompra(pedido.id));

        colunaAcoes.appendChild(botaoDetalhes);
        linha.appendChild(colunaAcoes);
        listaCompras.appendChild(linha);
    });
}

document.getElementById('busca-compras').addEventListener('submit', function (evento) {
    evento.preventDefault();
    carregarHistoricoCompras();
});
document.getElementById('termo-compra').addEventListener('input', carregarHistoricoCompras);
document.getElementById('criterio-compra').addEventListener('change', carregarHistoricoCompras);

function adicionarLinhaDetalhe(tabela, titulo, valor) {
    const linha = document.createElement('tr');
    linha.append(
        criarCelula(titulo, 'th'),
        criarCelula(valor)
    );
    tabela.appendChild(linha);
}

function abrirDetalhesCompra(id) {
    const pedidos = carregarPedidos();
    pedidoSelecionado = pedidos.find(pedido => pedido.id === id);

    if (!pedidoSelecionado) {
        return;
    }

    detalhesCompra.innerHTML = '';

    const cliente = pedidoSelecionado.cliente || {};
    const endereco = pedidoSelecionado.endereco || {};

    const secaoCliente = document.createElement('section');
    const tituloCliente = document.createElement('h3');
    tituloCliente.textContent = 'Cliente';
    secaoCliente.appendChild(tituloCliente);

    const tabelaCliente = document.createElement('table');
    adicionarLinhaDetalhe(tabelaCliente, 'ID', cliente.id || '—');
    adicionarLinhaDetalhe(tabelaCliente, 'Nome', cliente.nome || '—');
    adicionarLinhaDetalhe(tabelaCliente, 'E-mail', cliente.email || '—');
    secaoCliente.appendChild(tabelaCliente);

    const secaoItens = document.createElement('section');
    const tituloItens = document.createElement('h3');
    tituloItens.textContent = 'Produtos';
    secaoItens.appendChild(tituloItens);

    const tabelaItens = document.createElement('table');
    const cabecalhoItens = document.createElement('tr');
    cabecalhoItens.append(
        criarCelula('Produto', 'th'),
        criarCelula('Quantidade', 'th'),
        criarCelula('Preço unitário', 'th'),
        criarCelula('Total', 'th')
    );
    tabelaItens.appendChild(cabecalhoItens);

    (pedidoSelecionado.itens || []).forEach(item => {
        const linha = document.createElement('tr');
        linha.append(
            criarCelula(item.nome || 'Produto'),
            criarCelula(String(item.quantidade || 0)),
            criarCelula(formatarMoeda(item.precoUnitario)),
            criarCelula(formatarMoeda(
                Number(item.precoUnitario || 0) * Number(item.quantidade || 0)
            ))
        );
        tabelaItens.appendChild(linha);
    });

    secaoItens.appendChild(tabelaItens);

    const secaoResumo = document.createElement('section');
    const tituloResumo = document.createElement('h3');
    tituloResumo.textContent = 'Resumo da compra';
    secaoResumo.appendChild(tituloResumo);

    const tabelaResumo = document.createElement('table');
    adicionarLinhaDetalhe(tabelaResumo, 'Subtotal', formatarMoeda(pedidoSelecionado.subtotal));
    adicionarLinhaDetalhe(tabelaResumo, 'Desconto', formatarMoeda(pedidoSelecionado.desconto));
    adicionarLinhaDetalhe(tabelaResumo, 'Frete', formatarMoeda(pedidoSelecionado.frete));
    adicionarLinhaDetalhe(tabelaResumo, 'Total', formatarMoeda(pedidoSelecionado.total));
    adicionarLinhaDetalhe(tabelaResumo, 'Pagamento', pedidoSelecionado.formaPagamento || '—');
    adicionarLinhaDetalhe(
        tabelaResumo,
        'Data',
        pedidoSelecionado.dataHora
            ? new Date(pedidoSelecionado.dataHora).toLocaleString('pt-BR')
            : '—'
    );
    secaoResumo.appendChild(tabelaResumo);

    const secaoEndereco = document.createElement('section');
    const tituloEndereco = document.createElement('h3');
    tituloEndereco.textContent = 'Endereço de entrega';
    secaoEndereco.appendChild(tituloEndereco);

    const complemento = endereco.complemento
        ? `, ${endereco.complemento}`
        : '';

    const enderecoCompleto = [
        endereco.rua,
        endereco.numero,
        complemento,
        endereco.bairro,
        endereco.cidade,
        endereco.estado
    ].filter(Boolean).join(', ');

    const textoEndereco = document.createElement('p');
    textoEndereco.textContent = enderecoCompleto || 'Endereço não informado.';
    secaoEndereco.appendChild(textoEndereco);

    detalhesCompra.append(
        secaoCliente,
        secaoItens,
        secaoResumo,
        secaoEndereco
    );

    statusCompra.value = pedidoSelecionado.status || 'Aguardando pagamento';
    statusCompra.disabled = pedidoSelecionado.status === 'Cancelado';
    salvarStatusCompra.disabled = pedidoSelecionado.status === 'Cancelado';
    mensagemModal.textContent = pedidoSelecionado.status === 'Cancelado'
        ? 'Esta compra já foi cancelada e não pode ser reativada.'
        : '';

    modalCompra.showModal();
}

salvarStatusCompra.addEventListener('click', function () {
    if (!pedidoSelecionado) {
        return;
    }

    const novoStatus = statusCompra.value;
    const resultado = atualizarStatusPedido(
        pedidoSelecionado.id,
        novoStatus,
        produtos
    );

    if (!resultado.sucesso) {
        mensagemModal.textContent = resultado.mensagem;
        return;
    }

    if (novoStatus === 'Cancelado') {
        window.dispatchEvent(new Event('estoque-atualizado'));
    }

    pedidoSelecionado = resultado.pedido;
    mensagemModal.textContent = 'Status atualizado com sucesso.';
    carregarHistoricoCompras();
    atualizarIndicadores();

    if (novoStatus === 'Cancelado') {
        statusCompra.disabled = true;
        salvarStatusCompra.disabled = true;
        mensagemModal.textContent =
            'Compra cancelada. Os itens foram devolvidos ao estoque.';
    }
});

document.getElementById('fechar-modal-compra').addEventListener(
    'click',
    function () {
        modalCompra.close();
    }
);

modalCompra.addEventListener('click', function (evento) {
    if (evento.target === modalCompra) {
        modalCompra.close();
    }
});

// PAINEL DE INDICADORES

function atualizarIndicadores() {
    const clientes = carregarClientes();

    const pedidos = carregarPedidos().filter(
        pedido => pedido.status !== 'Cancelado'
    );

    const faturamento = pedidos.reduce(
        (total, pedido) => total + Number(pedido.total || 0),
        0
    );

    const ticketMedio = pedidos.length > 0
        ? faturamento / pedidos.length
        : 0;

    document.getElementById('indicador-clientes').textContent =
        clientes.length;

    document.getElementById('indicador-compras').textContent =
        pedidos.length;

    document.getElementById('indicador-faturamento').textContent =
        formatarMoeda(faturamento);

    document.getElementById('indicador-ticket').textContent =
        formatarMoeda(ticketMedio);

    atualizarProdutosMaisVendidos(pedidos);
    desenharGraficoVendas(pedidos);
}


// CINCO PRODUTOS MAIS VENDIDOS

function atualizarProdutosMaisVendidos(pedidos) {
    const lista = document.getElementById('produtos-mais-vendidos');
    const vendas = {};

    pedidos.forEach(pedido => {
        (pedido.itens || []).forEach(item => {
            const id = item.id || item.produtoId || item.nome;

            if (!vendas[id]) {
                vendas[id] = {
                    nome: item.nome || 'Produto',
                    quantidade: 0
                };
            }

            vendas[id].quantidade += Number(item.quantidade || 0);
        });
    });

    const maisVendidos = Object.values(vendas)
        .sort((a, b) => b.quantidade - a.quantidade)
        .slice(0, 5);

    lista.innerHTML = '';

    if (maisVendidos.length === 0) {
        lista.innerHTML = `
            <tr>
                <td colspan="3">Nenhuma venda registrada.</td>
            </tr>
        `;
        return;
    }

    maisVendidos.forEach((produto, indice) => {
        const linha = document.createElement('tr');

        linha.append(
            criarCelula(`${indice + 1}º`),
            criarCelula(produto.nome),
            criarCelula(String(produto.quantidade))
        );

        lista.appendChild(linha);
    });
}


// GRÁFICO DE VENDAS

function desenharGraficoVendas(pedidos) {
    const canvas = document.getElementById('grafico-vendas');
    const contexto = canvas.getContext('2d');

    const largura = canvas.clientWidth;
    const altura = 300;
    const escala = window.devicePixelRatio || 1;

    canvas.width = largura * escala;
    canvas.height = altura * escala;

    contexto.setTransform(escala, 0, 0, escala, 0, 0);
    contexto.clearRect(0, 0, largura, altura);

    const meses = [];
    const agora = new Date();

    for (let i = 5; i >= 0; i--) {
        const data = new Date(
            agora.getFullYear(),
            agora.getMonth() - i,
            1
        );

        meses.push({
            data,
            nome: data.toLocaleDateString('pt-BR', {
                month: 'short'
            }),
            valor: 0
        });
    }

    pedidos.forEach(pedido => {
        if (!pedido.dataHora) {
            return;
        }

        const dataPedido = new Date(pedido.dataHora);

        if (Number.isNaN(dataPedido.getTime())) {
            return;
        }

        const mes = meses.find(item =>
            item.data.getMonth() === dataPedido.getMonth() &&
            item.data.getFullYear() === dataPedido.getFullYear()
        );

        if (mes) {
            mes.valor += Number(pedido.total || 0);
        }
    });

    const maiorValor = Math.max(
        ...meses.map(mes => mes.valor),
        1
    );

    const margemEsquerda = 65;
    const margemDireita = 15;
    const margemSuperior = 20;
    const margemInferior = 45;

    const areaLargura = largura - margemEsquerda - margemDireita;
    const areaAltura = altura - margemSuperior - margemInferior;

    contexto.font = '12px Arial';
    contexto.textAlign = 'right';
    contexto.textBaseline = 'middle';

    // Linhas horizontais e valores.
    for (let i = 0; i <= 4; i++) {
        const valor = maiorValor - (maiorValor / 4) * i;
        const y = margemSuperior + (areaAltura / 4) * i;

        contexto.beginPath();
        contexto.moveTo(margemEsquerda, y);
        contexto.lineTo(largura - margemDireita, y);
        contexto.strokeStyle = '#cccccc';
        contexto.stroke();

        contexto.fillStyle = '#333333';
        contexto.fillText(
            valor.toLocaleString('pt-BR', {
                notation: 'compact',
                maximumFractionDigits: 1
            }),
            margemEsquerda - 8,
            y
        );
    }

    const larguraColuna = areaLargura / meses.length;
    const larguraBarra = larguraColuna * 0.5;

    meses.forEach((mes, indice) => {
        const alturaBarra = (mes.valor / maiorValor) * areaAltura;

        const x = margemEsquerda +
            indice * larguraColuna +
            (larguraColuna - larguraBarra) / 2;

        const y = margemSuperior + areaAltura - alturaBarra;

        contexto.fillStyle = '#d01f2a';
        contexto.fillRect(
            x,
            y,
            larguraBarra,
            alturaBarra
        );

        contexto.fillStyle = '#333333';
        contexto.textAlign = 'center';
        contexto.textBaseline = 'top';

        contexto.fillText(
            mes.nome,
            x + larguraBarra / 2,
            altura + 5
        );
    });
}

// MENSAGENS DE CONTATO

function carregarListaMensagens() {
    const lista = document.getElementById('lista-mensagens');
    const mensagens = carregarMensagens().reverse(); // mais recentes primeiro
    const naoLidas = mensagens.filter(mensagem => !mensagem.lida).length;

    document.getElementById('total-mensagens').textContent =
        `Total de mensagens: ${mensagens.length} (${naoLidas} não lidas)`;

    lista.innerHTML = '';

    if (mensagens.length === 0) {
        lista.innerHTML = `
            <tr>
                <td colspan="7">Nenhuma mensagem recebida.</td>
            </tr>
        `;
        return;
    }

    mensagens.forEach(mensagem => {
        const linha = document.createElement('tr');

        const data = mensagem.dataHora
            ? new Date(mensagem.dataHora).toLocaleString('pt-BR')
            : '—';

        const colunaAcoes = document.createElement('td');

        if (!mensagem.lida) {
            const botao = document.createElement('button');
            botao.type = 'button';
            botao.className = 'botao';
            botao.textContent = 'Marcar como lida';
            botao.addEventListener('click', function () {
                if (marcarMensagemLida(mensagem.id)) {
                    carregarListaMensagens();
                }
            });
            colunaAcoes.appendChild(botao);
        }

        linha.append(
            criarCelula(mensagem.id, 'th'),
            criarCelula(data),
            criarCelula(mensagem.nome),
            criarCelula(mensagem.email),
            criarCelula(mensagem.texto),
            criarCelula(mensagem.lida ? 'Lida' : 'Não lida'),
            colunaAcoes
        );

        lista.appendChild(linha);
    });
}


// IMPRESSÃO E EXPORTAÇÃO

// ATENÇÃO: ajuste a chave/formato conforme o que o sessao.js salva.
function obterAdministradorResponsavel() {
    const sessao = lerDados('sessao', null);

    return sessao?.nome ||
        buscarClientePorId(sessao?.id)?.nome ||
        'Não identificado';
}

function preencherEmissao() {
    const agora = new Date();
    const texto = `${agora.toLocaleDateString('pt-BR')} - ${agora.toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit'
    })}`;
    const admin = obterAdministradorResponsavel();

    document.querySelectorAll('.emissao').forEach(elemento => {
        elemento.textContent = texto;
        elemento.dateTime = agora.toISOString();
    });

    document.querySelectorAll('.responsavel').forEach(elemento => {
        elemento.textContent = admin;
    });
}

function dataParaArquivo() {
    return new Date().toISOString().slice(0, 10);
}

function exportarClientesCsv() {
    const linhas = [['ID', 'Nome', 'E-mail', 'CPF', 'Acesso']];

    clientesFiltrados.forEach(cliente => {
        linhas.push([
            cliente.id,
            cliente.nome,
            cliente.email,
            cliente.cpf,
            ehAdmin(cliente) ? 'Administrador' : (cliente.bloqueado ? 'Bloqueado' : 'Ativo')
        ]);
    });

    baixarCsv(`clientes-${dataParaArquivo()}.csv`, linhas);
}

function exportarComprasCsv() {
    const linhas = [['ID', 'Cliente', 'Produtos', 'Qtd.', 'Valor total', 'Data', 'Status']];

    obterComprasFiltradas().forEach(pedido => {
        const resumo = resumirPedido(pedido);

        linhas.push([
            pedido.id,
            resumo.cliente,
            resumo.produtos,
            resumo.quantidade,
            Number(pedido.total || 0).toFixed(2).replace('.', ','),
            resumo.data,
            pedido.status || 'Sem status'
        ]);
    });

    baixarCsv(`compras-${dataParaArquivo()}.csv`, linhas);
}

document.getElementById('botao-imprimir').addEventListener('click', () => window.print());
document.getElementById('exportar-clientes').addEventListener('click', exportarClientesCsv);
document.getElementById('exportar-compras').addEventListener('click', exportarComprasCsv);

// Antes de imprimir: data/hora atual e todos os clientes filtrados (sem paginação)
window.addEventListener('beforeprint', function () {
    imprimindo = true;
    preencherEmissao();
    atualizarTabelaClientes();
});

window.addEventListener('afterprint', function () {
    imprimindo = false;
    atualizarTabelaClientes();
});


// Inicialização
carregarRelatorioClientes();
carregarHistoricoCompras();
atualizarIndicadores();
preencherEmissao();
carregarListaMensagens();

window.addEventListener('resize', function () {
    desenharGraficoVendas(carregarPedidos().filter(
        pedido => pedido.status !== 'Cancelado'
    ));
});