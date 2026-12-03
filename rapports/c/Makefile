CC = gcc
CFLAGS = -O2 -Wall -Wextra

all: premiers racine

premiers: premiers.c
	$(CC) $(CFLAGS) -o $@ $< -lm

racine: racine.c
	$(CC) $(CFLAGS) -o $@ $< -lm

test: premiers racine
	./premiers test
	./racine test

clean:
	rm -f premiers racine

.PHONY: all test clean
