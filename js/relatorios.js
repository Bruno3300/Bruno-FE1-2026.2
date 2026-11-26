
import { carregarPedidos } from './storage.js';

const listaCompras = document.getElementById('lista-compras');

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

carregarHistoricoCompras();
