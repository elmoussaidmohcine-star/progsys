CC = gcc
CFLAGS = -O2 -Wall -Wextra

all: premiers racine parite lmo classes

premiers: premiers.c
	$(CC) $(CFLAGS) -o $@ $< -lm

racine: racine.c
	$(CC) $(CFLAGS) -o $@ $< -lm

lmo: lmo.c
	$(CC) $(CFLAGS) -fopenmp -o $@ $< -lm

classes: classes.c
	$(CC) $(CFLAGS) -fopenmp -o $@ $< -lm

parite: parite.c
	$(CC) $(CFLAGS) -fopenmp -o $@ $< -lm

test: premiers racine parite lmo classes
	./premiers test
	./racine test
	./parite test
	./lmo test
	./classes test

clean:
	rm -f premiers racine parite lmo classes

.PHONY: all test clean
