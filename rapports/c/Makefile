CC = gcc
CFLAGS = -O2 -Wall -Wextra

premiers: premiers.c
	$(CC) $(CFLAGS) -o $@ $< -lm

test: premiers
	./premiers test

clean:
	rm -f premiers

.PHONY: test clean
