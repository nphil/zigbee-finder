# Host-side unit tests (no ESP32 needed). `make -C tests/host`
CXX ?= c++
CXXFLAGS ?= -std=c++17 -Wall -Wextra -Werror -O1 -g

HDRS = ../../components/zigbee_finder/mac_frame.h ../../components/zigbee_finder/finder_core.h

test: test_main
	./test_main

test_main: test_main.cpp $(HDRS)
	$(CXX) $(CXXFLAGS) test_main.cpp -o test_main

clean:
	rm -f test_main

.PHONY: test clean
