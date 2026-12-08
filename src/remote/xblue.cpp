#include "third_party/cpp-httplib/httplib.h";
#include "third_party/nlohmann-json/single_include/nlohmann/json.hpp";
#include <iostream>;

using json = nlohmann::json;

int main(){
    httplib::ws::WebSocketClient client("ws://127.0.0.1:5003");
    auto x = json{{"name", "mmd"}};
    std::string name = x["name"].get<std::string>();

    if (!client.connect()){
        std::cerr << "connection faild" << std::endl;
        return 1;
    }
}
