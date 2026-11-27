
import { carregarClientes, carregarPedidos } from './storage.js';

// Elementos do relatório de clientes
const listaClientes = document.getElementById('lista-clientes');
const totalClientes = document.getElementById('total-clientes');
const termoCliente = document.getElementById('termo-cliente');
const criterioCliente = document.getElementById('criterio-cliente');
const botoesOrdenacao = document.querySelectorAll('.ordenar-cliente');
const botaoAnterior = document.getElementById('pagina-anterior');
const botaoProxima = document.getElementById('pagina-proxima');
const paginaAtual = document.getElementById('pagina-atual');

// Elementos do relatório de compras
const listaCompras = document.getElementById('lista-compras');

// Controle da tabela de clientes
let clientes = [];
let clientesFiltrados = [];
let pagina = 1;
const limitePorPagina = 10;

let colunaOrdenacao = 'id';
let ordemCrescente = true;


// CLIENTES

function carregarRelatorioClientes() {
    clientes = carregarClientes();
    clientesFiltrados = [...clientes];

    aplicarOrdenacao();
    atualizarTabelaClientes();
}


function aplicarOrdenacao() {
    clientesFiltrados.sort((a, b) => {
        let valorA = a[colunaOrdenacao] || '';
        let valorB = b[colunaOrdenacao] || '';

        valorA = String(valorA).toLocaleLowerCase('pt-BR');
        valorB = String(valorB).toLocaleLowerCase('pt-BR');

        if (valorA < valorB) {
            return ordemCrescente ? -1 : 1;
        }

        if (valorA > valorB) {
            return ordemCrescente ? 1 : -1;
        }

        return 0;
    });
}


function atualizarTabelaClientes() {
    listaClientes.innerHTML = '';

    const total = clientesFiltrados.length;
    const totalPaginas = Math.ceil(total / limitePorPagina);

    totalClientes.textContent = `Total de clientes: ${total}`;

    if (total === 0) {
        listaClientes.innerHTML = `
            <tr>
                <td colspan="4">Nenhum cliente encontrado.</td>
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
    const fim = inicio + limitePorPagina;

    const clientesPagina = clientesFiltrados.slice(inicio, fim);

    clientesPagina.forEach(cliente => {
        const linha = document.createElement('tr');

        linha.innerHTML = `
            <th scope="row">${cliente.id}</th>
            <td>${cliente.nome}</td>
            <td>${cliente.email}</td>
            <td>${cliente.cpf}</td>
        `;

        listaClientes.appendChild(linha);
    });

    paginaAtual.textContent = `Página ${pagina} de ${totalPaginas}`;

    botaoAnterior.disabled = pagina === 1;
    botaoProxima.disabled = pagina === totalPaginas;
}

// Busca de clientes
function buscarClientes(evento) {
    evento.preventDefault();

    const termo = termoCliente.value.trim().toLowerCase();
    const criterio = criterioCliente.value;

    clientesFiltrados = clientes.filter(cliente => {
        const valor = String(cliente[criterio] || '').toLowerCase();

        return valor.includes(termo);
    });

    pagina = 1;

    aplicarOrdenacao();
    atualizarTabelaClientes();
}


// Ordenação ao clicar no cabeçalho
botoesOrdenacao.forEach(botao => {
    botao.addEventListener('click', function () {
        const coluna = this.dataset.coluna;

        if (colunaOrdenacao === coluna) {
            ordemCrescente = !ordemCrescente;
        } else {
            colunaOrdenacao = coluna;
            ordemCrescente = true;
        }

        aplicarOrdenacao();
        atualizarTabelaClientes();
    });
});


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


// Eventos da busca
document.querySelector('#clientes form').addEventListener(
    'submit',
    buscarClientes
);


// COMPRAS

function carregarHistoricoCompras() {
    const pedidos = carregarPedidos();

    listaCompras.innerHTML = '';

    if (pedidos.length === 0) {
        listaCompras.innerHTML = `
            <tr>
                <td colspan="6">Nenhuma compra foi realizada.</td>
            </tr>
        `;

        return;
    }

    pedidos.forEach(pedido => {
        const linha = document.createElement('tr');

        let nomeCliente = 'Cliente não identificado';

        if (pedido.cliente) {
            nomeCliente = `${pedido.cliente.id} - ${pedido.cliente.nome}`;
        }

        const produtos = pedido.itens.map(item => {
            if (item.quantidade > 1) {
                return `${item.nome} (${item.quantidade}x)`;
            }

            return item.nome;
        });

        const quantidadeTotal = pedido.itens.reduce(
            (total, item) => total + item.quantidade,
            0
        );

        const valor = pedido.total.toLocaleString('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        });

        const data = new Date(pedido.dataHora).toLocaleDateString('pt-BR');

        linha.innerHTML = `
            <th scope="row">${pedido.id}</th>
            <td>${nomeCliente}</td>
            <td>
                <ul>
                    ${produtos.map(produto => `<li>${produto}</li>`).join('')}
                </ul>
            </td>
            <td>${quantidadeTotal}</td>
            <td>${valor}</td>
            <td>${data}</td>
        `;

        listaCompras.appendChild(linha);
    });
}


// Inicialização
carregarRelatorioClientes();
carregarHistoricoCompras();
