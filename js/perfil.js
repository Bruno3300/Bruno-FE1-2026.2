import {
    carregarClientes,
    atualizarCliente,
    removerCliente,
    removerDados,
    salvarDados,
    carregarPedidos
} from './storage.js';

import {
    validarNome,
    validarEmail,
    validarTelefone,
    validarSenha,
    validarConfirmacaoSenha,
    formatarCpf,
    formatarTelefone,
    gerarSalt,
    gerarHash
} from './utils.js';

import { exigirLogin } from './sessao.js';
import { mostrarToast, abrirModal, fecharModal, exibirErros } from './ui.js';


// Recuperar cliente logado
const cliente = exigirLogin();

if (cliente) {

    // Formulário e campos
    const formPerfil = document.getElementById('form-perfil');

    const campoId = document.getElementById('id-cliente');
    const campoNome = document.getElementById('nomecad');
    const campoCpf = document.getElementById('cpf');
    const campoEmail = document.getElementById('emailcad');
    const campoTelefone = document.getElementById('telefone');
    const campoSenha = document.getElementById('senha');
    const campoConfirma = document.getElementById('senha-confirma');

    // Mensagens de erro
    const erroNome = document.getElementById('erro-nome');
    const erroEmail = document.getElementById('erro-email');
    const erroTelefone = document.getElementById('erro-telefone');
    const erroSenha = document.getElementById('erro-senha');
    const erroConfirma = document.getElementById('erro-confirma');


    // Preencher campos com os dados do cliente
    campoId.value = cliente.id;
    campoNome.value = cliente.nome;
    campoCpf.value = formatarCpf(cliente.cpf);
    campoEmail.value = cliente.email;
    campoTelefone.value = formatarTelefone(cliente.telefone);

    campoTelefone.addEventListener('input', function () {
        campoTelefone.value = formatarTelefone(campoTelefone.value);
    });


    // Salvar alterações
    formPerfil.addEventListener('submit', async function (event) {
        event.preventDefault();

        // Ignorar o próprio cliente na verificação de e-mail repetido
        const outrosClientes = carregarClientes().filter(
            c => c.id !== cliente.id
        );

        const nome = campoNome.value.trim();
        const email = campoEmail.value.trim().toLowerCase();
        const telefone = campoTelefone.value.replace(/\D/g, '');
        const senha = campoSenha.value;
        const confirmacao = campoConfirma.value;

        // Senha só é validada se o cliente quiser alterá-la
        const alterarSenha = senha !== '' || confirmacao !== '';

        const temErro = exibirErros([
            [campoNome, erroNome, validarNome(nome)],
            [campoEmail, erroEmail, validarEmail(email, outrosClientes)],
            [campoTelefone, erroTelefone, validarTelefone(telefone)],
            [campoSenha, erroSenha, alterarSenha ? validarSenha(senha) : ''],
            [campoConfirma, erroConfirma, alterarSenha ? validarConfirmacaoSenha(senha, confirmacao) : '']
        ]);

        if (temErro) {
            return;
        }

        // Criar objeto atualizado
        const clienteAtualizado = { ...cliente, nome, email, telefone };

        if (senha !== '') {
            clienteAtualizado.salt = gerarSalt();
            clienteAtualizado.senhaHash = await gerarHash(senha, clienteAtualizado.salt);
        }

        // Verificar se houve alguma alteração
        if (JSON.stringify(clienteAtualizado) === JSON.stringify(cliente)) {
            mostrarToast('Nenhuma alteração foi realizada.', 'info');
            return;
        }

        if (atualizarCliente(clienteAtualizado)) {
            Object.assign(cliente, clienteAtualizado);

            campoSenha.value = '';
            campoConfirma.value = '';

            mostrarToast('Alterações salvas com sucesso!', 'sucesso');
        }
    });


    // Encerrar sessão e voltar para a página inicial
    function sair(mensagem) {
        removerDados('clienteLogado');
        salvarDados('mensagemLogin', mensagem);

        window.location.href = 'index.html';
    }

    // Sair da conta
    document.getElementById('botao-sair').addEventListener('click', function () {
        sair('logout-sucesso');
    });

    // Remover conta (com confirmação)
    document.getElementById('botao-remover-conta').addEventListener('click', function () {
        abrirModal('dialog-remover');
    });

    document.getElementById('cancelar-remocao').addEventListener('click', function () {
        fecharModal('dialog-remover');
    });

    document.getElementById('confirmar-remocao').addEventListener('click', function () {
        if (removerCliente(cliente.id)) {
            sair('conta-removida');
        }
    });



    // Histórico de pedidos do cliente
    const listaPedidos = document.getElementById('lista-pedidos');

    function formatarValor(valor) {
        return Number(valor || 0).toLocaleString('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        });
    }

    function adicionarDetalhe(container, titulo, valor) {
        const paragrafo = document.createElement('p');
        const rotulo = document.createElement('strong');

        rotulo.textContent = titulo + ': ';
        paragrafo.appendChild(rotulo);
        paragrafo.appendChild(document.createTextNode(valor || 'Não informado'));

        container.appendChild(paragrafo);
    }

    function carregarHistoricoPedidos() {
        const pedidos = carregarPedidos();

        const pedidosCliente = pedidos.filter(
            pedido => pedido.cliente && pedido.cliente.id === cliente.id
        );

        listaPedidos.innerHTML = '';

        if (pedidosCliente.length === 0) {
            const mensagem = document.createElement('p');
            mensagem.classList.add('pedidos-vazio');
            mensagem.textContent = 'Você ainda não realizou nenhuma compra.';

            listaPedidos.appendChild(mensagem);
            return;
        }

        // Mostrar os pedidos mais recentes primeiro
        pedidosCliente.reverse().forEach(pedido => {
            const data = new Date(pedido.dataHora);

            const dataFormatada = data.toLocaleDateString('pt-BR');
            const horaFormatada = data.toLocaleTimeString('pt-BR', {
                hour: '2-digit',
                minute: '2-digit'
            });

            const quantidadeItens = pedido.itens.reduce(
                (total, item) => total + item.quantidade,
                0
            );

            // Cartão do pedido
            const cartao = document.createElement('article');
            cartao.classList.add('pedido-card');

            const detalhes = document.createElement('details');
            detalhes.classList.add('pedido-detalhes');

            // Cabeçalho expansível
            const resumo = document.createElement('summary');
            resumo.classList.add('pedido-resumo');

            const identificacao = document.createElement('span');
            identificacao.classList.add('pedido-identificacao');
            identificacao.textContent = pedido.id;

            const dataResumo = document.createElement('span');
            dataResumo.classList.add('pedido-data');
            dataResumo.textContent = dataFormatada;

            const totalResumo = document.createElement('span');
            totalResumo.classList.add('pedido-total');
            totalResumo.textContent = formatarValor(pedido.total);

            const statusResumo = document.createElement('span');
            statusResumo.classList.add('pedido-status');
            statusResumo.textContent = pedido.status;

            resumo.append(
                identificacao,
                dataResumo,
                totalResumo,
                statusResumo
            );

            // Conteúdo dos detalhes
            const conteudo = document.createElement('div');
            conteudo.classList.add('pedido-conteudo');

            // Produtos
            const secaoProdutos = document.createElement('section');
            secaoProdutos.classList.add('pedido-secao');

            const tituloProdutos = document.createElement('h3');
            tituloProdutos.textContent = 'Produtos';

            const listaProdutos = document.createElement('ul');
            listaProdutos.classList.add('pedido-produtos');

            pedido.itens.forEach(item => {
                const produto = document.createElement('li');

                const nome = document.createElement('span');
                nome.textContent = `${item.nome} (${item.quantidade}x)`;

                const preco = document.createElement('strong');
                preco.textContent = formatarValor(
                    item.precoUnitario * item.quantidade
                );

                produto.append(nome, preco);
                listaProdutos.appendChild(produto);
            });

            secaoProdutos.append(tituloProdutos, listaProdutos);

            // Resumo financeiro
            const secaoValores = document.createElement('section');
            secaoValores.classList.add('pedido-secao');

            const tituloValores = document.createElement('h3');
            tituloValores.textContent = 'Resumo da compra';

            secaoValores.appendChild(tituloValores);

            adicionarDetalhe(secaoValores, 'Quantidade de itens', quantidadeItens);
            adicionarDetalhe(secaoValores, 'Subtotal', formatarValor(pedido.subtotal));
            adicionarDetalhe(secaoValores, 'Desconto', formatarValor(pedido.desconto));
            adicionarDetalhe(secaoValores, 'Frete', formatarValor(pedido.frete));
            adicionarDetalhe(secaoValores, 'Total', formatarValor(pedido.total));

            // Pagamento
            const secaoPagamento = document.createElement('section');
            secaoPagamento.classList.add('pedido-secao');

            const tituloPagamento = document.createElement('h3');
            tituloPagamento.textContent = 'Pagamento';

            secaoPagamento.appendChild(tituloPagamento);

            const formasPagamento = {
                pix: 'Pix',
                cartao: 'Cartão de crédito',
                boleto: 'Boleto'
            };

            adicionarDetalhe(
                secaoPagamento,
                'Forma de pagamento',
                formasPagamento[pedido.formaPagamento] || pedido.formaPagamento
            );

            adicionarDetalhe(secaoPagamento, 'Status', pedido.status);

            // Endereço
            if (pedido.endereco) {
                const secaoEndereco = document.createElement('section');
                secaoEndereco.classList.add('pedido-secao');

                const tituloEndereco = document.createElement('h3');
                tituloEndereco.textContent = 'Entrega';

                secaoEndereco.appendChild(tituloEndereco);

                const endereco = pedido.endereco;

                const enderecoCompleto = [
                    endereco.rua,
                    endereco.numero,
                    endereco.complemento,
                    endereco.bairro,
                    endereco.cidade,
                    endereco.estado
                ].filter(Boolean).join(', ');

                adicionarDetalhe(
                    secaoEndereco,
                    'Endereço',
                    enderecoCompleto
                );

                conteudo.appendChild(secaoEndereco);
            }

            // Data e horário
            const secaoData = document.createElement('section');
            secaoData.classList.add('pedido-secao');

            const tituloData = document.createElement('h3');
            tituloData.textContent = 'Data do pedido';

            secaoData.appendChild(tituloData);

            adicionarDetalhe(secaoData, 'Data', dataFormatada);
            adicionarDetalhe(secaoData, 'Horário', horaFormatada);

            conteudo.append(
                secaoProdutos,
                secaoValores,
                secaoPagamento,
                secaoData
            );

            detalhes.append(resumo, conteudo);
            cartao.appendChild(detalhes);
            listaPedidos.appendChild(cartao);
        });
    }

    carregarHistoricoPedidos();

}
