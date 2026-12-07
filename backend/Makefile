CC      = gcc
CFLAGS  = -O2 -Wall -Wextra -std=c99
SRCS    = server.c dsa_stack.c dsa_queue_ll.c dsa_sparse_csll.c dsa_trees_graph.c

ifeq ($(OS),Windows_NT)
  TARGET  = dsa_server.exe
  LDFLAGS = -lws2_32 -lm
else
  TARGET  = dsa_server
  LDFLAGS = -lm
endif

all: $(TARGET)

$(TARGET): $(SRCS) dsa.h
	$(CC) $(CFLAGS) $(SRCS) -o $(TARGET) $(LDFLAGS)

run: $(TARGET)
	./$(TARGET)

clean:
	rm -f $(TARGET) dsa_server.exe dsa_server *.o
