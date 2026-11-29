import {
    carregarClientes,
    atualizarCliente,
    carregarPedidos,
    atualizarStatusPedido
} from './storage.js';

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
    const clientesPagina = clientesFiltrados.slice(
        inicio,
        inicio + limitePorPagina
    );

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

function carregarHistoricoCompras() {
    const pedidos = carregarPedidos();

    listaCompras.innerHTML = '';

    if (pedidos.length === 0) {
        listaCompras.innerHTML = `
            <tr>
                <td colspan="8">Nenhuma compra foi realizada.</td>
            </tr>
        `;
        return;
    }

    pedidos.forEach(pedido => {
        const linha = document.createElement('tr');
        const nomeCliente = pedido.cliente
            ? `${pedido.cliente.id} - ${pedido.cliente.nome}`
            : 'Cliente não identificado';

        const produtosPedido = (pedido.itens || []).map(item => {
            return item.quantidade > 1
                ? `${item.nome} (${item.quantidade}x)`
                : item.nome;
        });

        const quantidadeTotal = (pedido.itens || []).reduce(
            (total, item) => total + Number(item.quantidade || 0),
            0
        );

        const data = pedido.dataHora
            ? new Date(pedido.dataHora).toLocaleDateString('pt-BR')
            : '—';

        linha.append(
            criarCelula(pedido.id, 'th'),
            criarCelula(nomeCliente),
            criarCelula(produtosPedido.join(', ')),
            criarCelula(String(quantidadeTotal)),
            criarCelula(formatarMoeda(pedido.total)),
            criarCelula(data),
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


// Inicialização
carregarRelatorioClientes();
carregarHistoricoCompras();