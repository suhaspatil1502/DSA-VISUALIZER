# Multi-stage Dockerfile to host the Native C99 Backend + Frontend on Render/Koyeb/Fly.io
FROM gcc:13-bookworm AS builder
WORKDIR /src
COPY backend/ ./backend/
RUN gcc -O2 -Wall -Wextra -std=c99 \
    backend/server.c backend/dsa_stack.c backend/dsa_queue_ll.c \
    backend/dsa_sparse_csll.c backend/dsa_trees_graph.c \
    -o /src/dsa_server -lm

FROM debian:bookworm-slim
WORKDIR /app
COPY --from=builder /src/dsa_server ./dsa_server
COPY index.html ./
COPY css/ ./css/
COPY js/ ./js/
ENV PORT=3000
EXPOSE 3000
CMD ["./dsa_server"]
