
import { exigirLogin } from './sessao.js';
import { carregarCarrinho, salvarPedido, validarEbaixarEstoque } from './storage.js';
import { obterResumoPedido, reiniciarPedido } from './carrinho.js';
import { exibirErros } from './ui.js';
import { produtos } from '../data/produtos.js';
import { mostrarToast } from './ui.js';

import {
    formatarCartao,
    formatarValidade,
    validarNumeroCartao,
    validarValidadeCartao,
    validarCvv
} from './utils.js';


// Elementos do checkout
const botaoFinalizar = document.getElementById('botao-continuar');
const botaoVoltarCarrinho = document.getElementById('botao-voltar-carrinho');
const botaoConfirmar = document.getElementById('botao-confirmar-compra');

const secaoCarrinho = document.getElementById('carrinho');
const checkout = document.getElementById('checkout');
const confirmacao = document.getElementById('confirmacao');

const etapas = document.querySelectorAll('.checkout-etapa');
const indicadores = document.querySelectorAll('[data-indicador]');

// Formulários
const formEndereco = document.getElementById('form-endereco');
const formPagamento = document.getElementById('form-pagamento');

// Pagamento
const campoForma = document.getElementById('forma-pagamento');
const dadosCartao = document.getElementById('dados-cartao');
const campoCartao = document.getElementById('cartao-numero');
const campoValidade = document.getElementById('cartao-validade');
const campoCvv = document.getElementById('cartao-cvv');

const erroForma = document.getElementById('erro-forma-pagamento');
const erroCartao = document.getElementById('erro-cartao-numero');
const erroValidade = document.getElementById('erro-cartao-validade');
const erroCvv = document.getElementById('erro-cartao-cvv');

let etapaAtual = 1;


// Mostrar etapa do checkout
function mostrarEtapa(numero) {
    etapaAtual = numero;

    etapas.forEach(etapa => {
        etapa.hidden = Number(etapa.dataset.etapa) !== numero;
    });

    indicadores.forEach(indicador => {
        indicador.classList.toggle(
            'ativa',
            Number(indicador.dataset.indicador) === numero
        );
    });

    checkout.scrollIntoView({ behavior: 'smooth' });
}


// Iniciar checkout
if (botaoFinalizar) {
    botaoFinalizar.addEventListener('click', function () {
        const cliente = exigirLogin();

        if (!cliente) {
            return;
        }

        if (carregarCarrinho(cliente.id).length === 0) {
            return;
        }

        const resumo = obterResumoPedido();

        if (resumo.cep === null) {
            document.getElementById('erro-cep').textContent =
                'Calcule o frete com o seu CEP para finalizar a compra.';

            document.getElementById('cep').focus();
            return;
        }

        secaoCarrinho.hidden = true;
        checkout.hidden = false;

        mostrarEtapa(1);
    });
}


// Voltar ao carrinho
if (botaoVoltarCarrinho) {
    botaoVoltarCarrinho.addEventListener('click', function () {
        checkout.hidden = true;
        secaoCarrinho.hidden = false;

        secaoCarrinho.scrollIntoView({ behavior: 'smooth' });
    });
}


// Validar endereço
function validarEndereco() {
    const campos = [
        {
            id: 'endereco-rua',
            erro: 'erro-endereco-rua',
            mensagem: 'Informe a rua.'
        },
        {
            id: 'endereco-numero',
            erro: 'erro-endereco-numero',
            mensagem: 'Informe o número.'
        },
        {
            id: 'endereco-bairro',
            erro: 'erro-endereco-bairro',
            mensagem: 'Informe o bairro.'
        },
        {
            id: 'endereco-cidade',
            erro: 'erro-endereco-cidade',
            mensagem: 'Informe a cidade.'
        },
        {
            id: 'endereco-estado',
            erro: 'erro-endereco-estado',
            mensagem: 'Informe a UF com duas letras.'
        }
    ];

    let valido = true;
    let primeiroCampoInvalido = null;

    campos.forEach(campo => {
        const input = document.getElementById(campo.id);
        const elementoErro = document.getElementById(campo.erro);

        let mensagem = '';

        if (input.value.trim() === '') {
            mensagem = campo.mensagem;
        } else if (
            campo.id === 'endereco-estado' &&
            !/^[A-Za-z]{2}$/.test(input.value.trim())
        ) {
            mensagem = 'Informe uma UF válida com duas letras.';
        }

        elementoErro.textContent = mensagem;

        if (mensagem) {
            valido = false;

            if (!primeiroCampoInvalido) {
                primeiroCampoInvalido = input;
            }
        }
    });

    if (primeiroCampoInvalido) {
        primeiroCampoInvalido.focus();
    }

    return valido;
}


// Impedir envio tradicional dos formulários
[formEndereco, formPagamento].forEach(form => {
    if (form) {
        form.addEventListener('submit', evento => {
            evento.preventDefault();
        });
    }
});


// Mostrar os campos do cartão quando necessário
if (campoForma) {
    campoForma.addEventListener('change', function () {
        dadosCartao.hidden = campoForma.value !== 'cartao';

        erroForma.textContent = '';
        erroCartao.textContent = '';
        erroValidade.textContent = '';
        erroCvv.textContent = '';
    });
}


// Máscaras dos campos do cartão
if (campoCartao) {
    campoCartao.addEventListener('input', function () {
        campoCartao.value = formatarCartao(campoCartao.value);
    });
}

if (campoValidade) {
    campoValidade.addEventListener('input', function () {
        campoValidade.value = formatarValidade(campoValidade.value);
    });
}

if (campoCvv) {
    campoCvv.addEventListener('input', function () {
        campoCvv.value = campoCvv.value.replace(/\D/g, '').slice(0, 4);
    });
}


// Validar pagamento
function validarPagamento() {
    const forma = campoForma.value;
    const cartao = forma === 'cartao';

    const temErro = exibirErros([
        [
            campoForma,
            erroForma,
            forma ? '' : 'Escolha uma forma de pagamento.'
        ],
        [
            campoCartao,
            erroCartao,
            cartao ? validarNumeroCartao(campoCartao.value) : ''
        ],
        [
            campoValidade,
            erroValidade,
            cartao ? validarValidadeCartao(campoValidade.value) : ''
        ],
        [
            campoCvv,
            erroCvv,
            cartao ? validarCvv(campoCvv.value) : ''
        ]
    ]);

    return !temErro;
}


// Navegação entre etapas
document.addEventListener('click', function (evento) {
    const botaoProxima = evento.target.closest('[data-proxima]');
    const botaoVoltar = evento.target.closest('[data-voltar]');

    if (botaoProxima) {
        const proximaEtapa = Number(botaoProxima.dataset.proxima);

        if (etapaAtual === 1 && !validarEndereco()) {
            return;
        }

        mostrarEtapa(proximaEtapa);
    }

    if (botaoVoltar) {
        mostrarEtapa(Number(botaoVoltar.dataset.voltar));
    }
});


// Mensagens de pagamento
const mensagensPagamento = {
    pix: 'Pague com o Pix para liberar o envio do seu pedido.',
    cartao: 'Pagamento no cartão aprovado.',
    boleto: 'O boleto vence em 3 dias úteis. O envio ocorre após a compensação.'
};


// Confirmar compra
if (botaoConfirmar) {
    botaoConfirmar.addEventListener('click', function () {
        const cliente = exigirLogin();

        if (!cliente || !validarPagamento()) {
            return;
        }

        const resumo = obterResumoPedido();

        if (resumo.itens.length === 0) {
            return;
        }

        const resultadoEstoque = validarEbaixarEstoque(
            resumo.itens,
            produtos
        );

        if (!resultadoEstoque.sucesso) {
            const mensagens = resultadoEstoque.indisponiveis.map(item => {
                return `${item.nome}: disponíveis ${item.disponivel}, solicitados ${item.solicitado}.`;
            });

            mostrarToast(
                'Não foi possível finalizar a compra. ' + mensagens.join(' '),
                'info'
            );

            return;
        }

        const forma = campoForma.value;

        const pedido = {
            cliente: {
                id: cliente.id,
                nome: cliente.nome,
                email: cliente.email
            },

            itens: resumo.itens.map(item => ({
                id: item.produtoId,
                nome: item.nome,
                precoUnitario: item.preco,
                quantidade: item.quantidade
            })),

            subtotal: resumo.totalProdutos,
            desconto: resumo.desconto,
            frete: resumo.frete,
            total: resumo.total,

            formaPagamento: forma,

            dataHora: new Date().toISOString(),

            status: forma === 'cartao' ? 'Pago' : 'Aguardando pagamento',

            endereco: {
                rua: document.getElementById('endereco-rua').value.trim(),
                numero: document.getElementById('endereco-numero').value.trim(),
                complemento: document.getElementById('endereco-complemento').value.trim(),
                bairro: document.getElementById('endereco-bairro').value.trim(),
                cidade: document.getElementById('endereco-cidade').value.trim(),
                estado: document.getElementById('endereco-estado').value.trim().toUpperCase()
            }
        };

        // Salvar pedido e receber o ID automático
        const pedidoSalvo = salvarPedido(pedido);

        window.dispatchEvent(new Event('estoque-atualizado'));

        // Limpar carrinho
        reiniciarPedido(cliente.id);

        // Limpar formulários
        formEndereco.reset();
        formPagamento.reset();
        dadosCartao.hidden = true;

        // Mostrar confirmação
        document.getElementById('numero-pedido').textContent = pedidoSalvo.id;
        document.getElementById('mensagem-pagamento').textContent =
            mensagensPagamento[forma];

        checkout.hidden = true;
        confirmacao.hidden = false;

        confirmacao.scrollIntoView({ behavior: 'smooth' });
    });
}
