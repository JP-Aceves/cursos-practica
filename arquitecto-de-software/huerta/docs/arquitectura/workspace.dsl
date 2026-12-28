workspace "Huerta" "Cestas de temporada para 12.000 hogares" {
    model {
        socio = person "Socio" "Elige su cesta antes del jueves a las ocho"
        agricultor = person "Agricultor" "Dice qué va a cosechar"
        nora = person "Nora" "Gerente"

        huerta = softwareSystem "Huerta" "Pedidos, almacén y reparto" {
            app = container "App" "Pedidos, Almacén y Reparto en un solo programa" "Java 21"
            cobros = container "Cobros" "Recibos y saldos" "Java 21"
            fachada = container "Fachada" "Manda cada ruta a Cobros o a Vega" "Java 21"
            base = container "Base" "Cestas, cosechas y rutas" "PostgreSQL 18" "Base"
            baseCobros = container "Base de Cobros" "Recibos y libro de saldos" "PostgreSQL 18" "Base"
            correo = container "Correo" "Hechos entre programas" "RabbitMQ 4" "Cola"
        }
        vega = softwareSystem "Vega" "Facturación de 2009" "Viejo"
        banco = softwareSystem "Banco" "Cobra los recibos"

        socio -> app "Hace su pedido" "HTTPS"
        agricultor -> app "Apunta la cosecha" "HTTPS"
        nora -> app "Mira y corrige" "HTTPS"
        app -> base "Lee y escribe" "JDBC"
        app -> correo "Deja «cesta cerrada»" "AMQP"
        correo -> cobros "Entrega «cesta cerrada»" "AMQP"
        app -> fachada "Pregunta por un recibo" "HTTP"
        fachada -> cobros "Lo que ya se ha movido" "HTTP"
        fachada -> vega "Lo que falta" "HTTP"
        cobros -> baseCobros "Lee y escribe" "JDBC"
        cobros -> banco "Pide el cobro" "HTTPS"
    }
    views {
        systemContext huerta "Contexto" {
            include *
        }
        container huerta "Contenedores" {
            include *
        }
        dynamic huerta "JuevesALasOcho" "Una cesta se cierra" {
            socio -> app "Cierra su cesta"
            app -> base "Guarda la cesta y el mensaje, juntos"
            app -> correo "Deja «cesta cerrada»"
            correo -> cobros "La entrega, quizá dos veces"
            cobros -> baseCobros "Apunta el recibo una sola vez"
            cobros -> banco "Pide el cobro"
        }
    }
}
