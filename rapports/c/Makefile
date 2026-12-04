CC = gcc
CFLAGS = -O2 -Wall -Wextra

all: premiers racine parite

premiers: premiers.c
	$(CC) $(CFLAGS) -o $@ $< -lm

racine: racine.c
	$(CC) $(CFLAGS) -o $@ $< -lm

parite: parite.c
	$(CC) $(CFLAGS) -fopenmp -o $@ $< -lm

test: premiers racine parite
	./premiers test
	./racine test
	./parite test

clean:
	rm -f premiers racine parite

.PHONY: all test clean
